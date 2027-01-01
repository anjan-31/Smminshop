import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { getGlobalSettings } from "@/lib/settings";
import { formatInr, getClientIp } from "@/lib/utils";
import {
  creditYoutubeSubscribeReward,
  evaluateSubscriberIncrease,
  fetchOfficialYoutubeChannelStats,
  getYoutubeCredentials,
  MIN_SUBSCRIBE_WAIT_MS,
  YT_ALREADY_CLAIMED_ERR,
  YT_CONCURRENT_CONSUMED_ERR,
} from "@/lib/youtubeSubscribe";
import { Order, YoutubeSubscribeClaim } from "@/models";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;
  const rl = checkRateLimit(`yt-sub-verify:${user._id}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification checks. Please wait a minute and retry." },
      { status: 429 }
    );
  }

  try {
    const settings = await getGlobalSettings();
    const rewardInr = Math.max(0, Number(settings.youtubeSubscribeRewardInr ?? 5));
    if (settings.youtubeSubscribeRewardEnabled === false || rewardInr <= 0) {
      return NextResponse.json(
        { error: "YouTube subscribe promotion is currently disabled." },
        { status: 400 }
      );
    }

    const claim = await YoutubeSubscribeClaim.findOne({ userId: user._id });
    if (user.youtubeSubscribeBonusClaimed || claim?.status === "claimed") {
      return NextResponse.json({
        verified: true,
        credited: false,
        alreadyClaimed: true,
        message: "Your YouTube subscribe reward has already been credited.",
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
          error: `Place at least 1 order first to redeem your ${formatInr(rewardInr)} YouTube subscribe bonus.`,
        },
        { status: 403 }
      );
    }

    if (user.phone) {
      const phoneDuplicate = await YoutubeSubscribeClaim.findOne({
        phone: user.phone,
        status: "claimed",
      });
      if (phoneDuplicate) {
        return NextResponse.json(
          { error: "This mobile number has already claimed the YouTube bonus." },
          { status: 409 }
        );
      }
    }

    const creds = getYoutubeCredentials(settings);
    if (creds.verificationMode === "oauth_subscription") {
      return NextResponse.json(
        { error: "Please use the Google YouTube verification button." },
        { status: 400 }
      );
    }

    if (!claim || claim.status !== "pending") {
      return NextResponse.json(
        {
          verified: false,
          credited: false,
          error: `Click '1. Open @${creds.handle} & Subscribe' first.`,
        },
        { status: 400 }
      );
    }

    const elapsedMs = Date.now() - claim.startedAt.getTime();
    if (elapsedMs < MIN_SUBSCRIBE_WAIT_MS) {
      const waitSec = Math.ceil((MIN_SUBSCRIBE_WAIT_MS - elapsedMs) / 1000);
      return NextResponse.json({
        verified: false,
        credited: false,
        waitSecondsRemaining: waitSec,
        message: `Please subscribe to @${creds.handle} on YouTube first and wait ${waitSec}s before verifying.`,
      });
    }

    if (!creds.apiKey) {
      return NextResponse.json(
        {
          verified: false,
          credited: false,
          notConfigured: true,
          error: "YouTube Data API key is missing in Admin Settings.",
        },
        { status: 503 }
      );
    }

    const live = await fetchOfficialYoutubeChannelStats({
      apiKey: creds.apiKey,
      channelId: creds.channelId,
      handle: creds.handle,
    });
    const evalResult = evaluateSubscriberIncrease({
      baselineSubscribers: claim.baselineSubscribers,
      globalLastVerifiedSubscribers: settings.youtubeLastVerifiedSubscribers,
      currentSubscribers: live.subscriberCount,
    });

    if (!evalResult.increased) {
      return NextResponse.json({
        verified: false,
        credited: false,
        baselineSubscribers: evalResult.effectiveBaseline,
        currentSubscribers: live.subscriberCount,
        message: `Subscriber increase not detected yet on @${creds.handle}. Note: YouTube public counts above 1,000 update in steps of 10 — switch Admin Settings to Google YouTube Subscription Check for instant per-user verification.`,
      });
    }

    const rewardRes = await creditYoutubeSubscribeReward({
      userId: user._id.toString(),
      channelId: live.channelId,
      handle: creds.handle,
      method: "channel_count",
      baselineSubscribers: evalResult.effectiveBaseline,
      verifiedSubscribers: live.subscriberCount,
      ipAddress: getClientIp(req.headers),
    });

    if (rewardRes.alreadyClaimed) {
      return NextResponse.json({
        verified: true,
        credited: false,
        alreadyClaimed: true,
        message: "Your YouTube subscribe reward has already been claimed.",
      });
    }

    return NextResponse.json({
      verified: true,
      credited: true,
      rewardAmountInr: rewardRes.rewardInr,
      newBalance: rewardRes.newBalance,
      message: `Verified! YouTube subscription confirmed and ${formatInr(rewardRes.rewardInr)} added to your wallet.`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === YT_ALREADY_CLAIMED_ERR) {
      return NextResponse.json({
        verified: true,
        credited: false,
        alreadyClaimed: true,
        message: "Your YouTube subscribe reward has already been claimed.",
      });
    }
    if (msg === YT_CONCURRENT_CONSUMED_ERR) {
      return NextResponse.json({
        verified: false,
        credited: false,
        message:
          "Another verification completed on that subscriber step. Please refresh and retry.",
      });
    }

    console.error("[Promo:Youtube:Verify]", err);
    return NextResponse.json(
      {
        verified: false,
        credited: false,
        error: msg || "Unable to verify YouTube subscription right now.",
      },
      { status: 503 }
    );
  }
}
