import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withOptionalTransaction } from "@/lib/db";
import {
  evaluateFollowerIncrease,
  fetchOfficialInstagramFollowerCount,
  getInstagramGraphCredentials,
  MIN_FOLLOW_WAIT_MS,
  normalizeInstagramHandleInput,
} from "@/lib/instagramFollow";
import { checkRateLimit } from "@/lib/rateLimit";
import { getGlobalSettings } from "@/lib/settings";
import { formatInr, roundInr } from "@/lib/utils";
import { createNotification, creditWalletAtomic } from "@/lib/wallet";
import { AdminSetting, InstagramFollowClaim, Order, User } from "@/models";

const CONCURRENT_CONSUMED_ERR = "CONCURRENT_FOLLOWER_CONSUMED";
const ALREADY_CLAIMED_ERR = "ALREADY_CLAIMED";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;
  const rl = checkRateLimit(`ig-follow-verify:${user._id}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification checks. Please wait a minute and retry." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const cleanHandle = normalizeInstagramHandleInput(
      typeof body?.instagramUsername === "string" ? body.instagramUsername : ""
    );

    const settings = await getGlobalSettings();
    const rewardInr = roundInr(
      Math.max(0, Number(settings.instagramFollowRewardInr ?? 5)),
      2
    );
    if (settings.instagramFollowRewardEnabled === false || rewardInr <= 0) {
      return NextResponse.json(
        { error: "Instagram follow promotion is currently disabled." },
        { status: 400 }
      );
    }

    const claim = await InstagramFollowClaim.findOne({ userId: user._id });
    if (user.instagramFollowBonusClaimed || claim?.status === "claimed") {
      return NextResponse.json({
        verified: true,
        credited: false,
        alreadyClaimed: true,
        message: "Your Instagram follow reward has already been credited.",
      });
    }

    const orderCount = await Order.countDocuments({
      userId: user._id,
      status: { $nin: ["Cancelled", "Refunded"] },
    });
    if (orderCount < 1) {
      return NextResponse.json(
        {
          verified: false,
          credited: false,
          requiresOrder: true,
          error: `Place at least 1 order first to redeem your ${formatInr(rewardInr)} Instagram follow bonus.`,
        },
        { status: 403 }
      );
    }

    if (user.phone) {
      const phoneDuplicate = await InstagramFollowClaim.findOne({
        phone: user.phone,
        status: "claimed",
      });
      if (phoneDuplicate) {
        return NextResponse.json(
          { error: "This mobile number has already claimed the follow bonus." },
          { status: 409 }
        );
      }
    }

    if (!claim || claim.status !== "pending") {
      return NextResponse.json(
        {
          verified: false,
          credited: false,
          error:
            "Click '1. Follow @indsmm.shop on Instagram' first so we can capture your starting follower count.",
        },
        { status: 400 }
      );
    }

    const elapsedMs = Date.now() - claim.startedAt.getTime();
    if (elapsedMs < MIN_FOLLOW_WAIT_MS) {
      const waitSec = Math.ceil((MIN_FOLLOW_WAIT_MS - elapsedMs) / 1000);
      return NextResponse.json({
        verified: false,
        credited: false,
        waitSecondsRemaining: waitSec,
        message: `Please follow @indsmm.shop on Instagram first and wait ${waitSec}s before verifying.`,
      });
    }

    const creds = getInstagramGraphCredentials(settings);
    if (!creds.accessToken) {
      return NextResponse.json(
        {
          verified: false,
          credited: false,
          notConfigured: true,
          error:
            "Live Instagram follower verification requires connecting your Meta Graph API token in Admin Settings.",
        },
        { status: 503 }
      );
    }

    const live = await fetchOfficialInstagramFollowerCount(creds);
    const evalResult = evaluateFollowerIncrease({
      baselineFollowers: claim.baselineFollowers,
      globalLastVerifiedFollowers: settings.instagramLastVerifiedFollowers,
      currentFollowers: live.followersCount,
    });

    if (!evalResult.increased) {
      return NextResponse.json({
        verified: false,
        credited: false,
        baselineFollowers: evalResult.effectiveBaseline,
        currentFollowers: live.followersCount,
        message:
          "Follower increase not detected yet on @indsmm.shop. Follow the account first and try again — wallet credit is only added when follower count increases.",
      });
    }

    const txResult = await withOptionalTransaction(async (session) => {
      // Atomically consume exactly +1 follower growth so simultaneous requests cannot share one increment.
      const consumed = await AdminSetting.findOneAndUpdate(
        {
          key: "global",
          $or: [
            { instagramLastVerifiedFollowers: null },
            { instagramLastVerifiedFollowers: { $exists: false } },
            { instagramLastVerifiedFollowers: { $lt: live.followersCount } },
          ],
        },
        {
          $set: {
            instagramLastVerifiedFollowers: evalResult.nextHighWaterMark,
            instagramLastFollowerSyncAt: new Date(),
          },
        },
        { session: session ?? undefined, returnDocument: "after" }
      );

      if (!consumed) {
        throw new Error(CONCURRENT_CONSUMED_ERR);
      }

      const lockedUser = await User.findOneAndUpdate(
        { _id: user._id, instagramFollowBonusClaimed: { $ne: true } },
        {
          $set: {
            instagramFollowBonusClaimed: true,
            instagramFollowPopupDismissed: true,
            instagramFollowClaimedAt: new Date(),
            instagramFollowHandle: cleanHandle || claim.instagramUsername || "",
          },
        },
        { session: session ?? undefined, returnDocument: "after" }
      );

      if (!lockedUser) {
        throw new Error(ALREADY_CLAIMED_ERR);
      }

      await InstagramFollowClaim.findOneAndUpdate(
        { _id: claim._id, userId: user._id, status: "pending" },
        {
          $set: {
            status: "claimed",
            verifiedFollowers: live.followersCount,
            claimedAt: new Date(),
            rewardAmountInr: rewardInr,
            instagramUsername: cleanHandle || claim.instagramUsername || "",
          },
        },
        { session: session ?? undefined }
      );

      const creditRes = await creditWalletAtomic({
        userId: user._id,
        amount: rewardInr,
        type: "promo_bonus",
        paymentMethod: "instagram_promo",
        description: `Instagram Follow Reward (@${live.username}, ${evalResult.effectiveBaseline} → ${live.followersCount})`,
        metadata: {
          instagramHandle: cleanHandle || claim.instagramUsername || "",
          baselineFollowers: evalResult.effectiveBaseline,
          verifiedFollowers: live.followersCount,
        },
        session,
      });

      return {
        newBalance: creditRes.wallet.balance,
      };
    });

    await createNotification({
      userId: user._id,
      type: "payment",
      title: `${formatInr(rewardInr)} Instagram Follow Bonus Credited!`,
      message: `Thank you for following @${live.username}! Your follow was verified (${evalResult.effectiveBaseline} → ${live.followersCount} followers) and ${formatInr(rewardInr)} has been added to your wallet.`,
      link: "/dashboard",
      sendEmailToo: true,
    });

    return NextResponse.json({
      verified: true,
      credited: true,
      rewardAmountInr: rewardInr,
      newBalance: txResult.newBalance,
      baselineFollowers: evalResult.effectiveBaseline,
      currentFollowers: live.followersCount,
      message: `Verified! Follower count increased and ${formatInr(rewardInr)} has been added to your wallet.`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === ALREADY_CLAIMED_ERR) {
      return NextResponse.json({
        verified: true,
        credited: false,
        alreadyClaimed: true,
        message: "Your Instagram follow reward has already been claimed.",
      });
    }
    if (msg === CONCURRENT_CONSUMED_ERR) {
      return NextResponse.json({
        verified: false,
        credited: false,
        message:
          "Another verification completed on that follower update. Please refresh and verify after confirming your follow.",
      });
    }

    console.error("[Promo:Instagram:Verify]", err);
    return NextResponse.json(
      {
        verified: false,
        credited: false,
        error:
          msg ||
          "Unable to verify Instagram follow right now. Please try again shortly.",
      },
      { status: 503 }
    );
  }
}
