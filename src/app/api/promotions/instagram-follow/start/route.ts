import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import {
  ACTIVE_CLAIM_WINDOW_MS,
  fetchOfficialInstagramFollowerCount,
  getInstagramGraphCredentials,
  normalizeInstagramHandleInput,
} from "@/lib/instagramFollow";
import { checkRateLimit } from "@/lib/rateLimit";
import { getGlobalSettings } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { InstagramFollowClaim } from "@/models";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;
  const rl = checkRateLimit(`ig-follow-start:${user._id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a minute and retry." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const cleanHandle = normalizeInstagramHandleInput(
      typeof body?.instagramUsername === "string" ? body.instagramUsername : ""
    );

    const settings = await getGlobalSettings();
    const rewardInr = Math.max(0, Number(settings.instagramFollowRewardInr ?? 5));
    if (settings.instagramFollowRewardEnabled === false || rewardInr <= 0) {
      return NextResponse.json(
        { error: "Instagram follow reward promotion is currently paused." },
        { status: 400 }
      );
    }

    if (user.instagramFollowBonusClaimed) {
      return NextResponse.json(
        { error: "You have already claimed your Instagram follow bonus." },
        { status: 409 }
      );
    }

    if (user.phone) {
      const phoneClaim = await InstagramFollowClaim.findOne({
        phone: user.phone,
        status: "claimed",
      });
      if (phoneClaim) {
        return NextResponse.json(
          { error: "This mobile number has already claimed the follow bonus." },
          { status: 409 }
        );
      }
    }

    const creds = getInstagramGraphCredentials(settings);
    if (!creds.accessToken) {
      return NextResponse.json(
        {
          notConfigured: true,
          error:
            "Live Instagram follower verification is waiting for the official Meta Graph API token in Admin Settings.",
        },
        { status: 503 }
      );
    }

    const live = await fetchOfficialInstagramFollowerCount(creds);
    const now = new Date();
    const recentCutoff = new Date(Date.now() - ACTIVE_CLAIM_WINDOW_MS);

    // Recover the global high-water mark if unfollows dropped count while no pending claims are active.
    if (
      settings.instagramLastVerifiedFollowers == null ||
      live.followersCount < settings.instagramLastVerifiedFollowers
    ) {
      const activePendingCount = await InstagramFollowClaim.countDocuments({
        status: "pending",
        userId: { $ne: user._id },
        startedAt: { $gte: recentCutoff },
      });
      if (
        settings.instagramLastVerifiedFollowers == null ||
        activePendingCount === 0
      ) {
        settings.instagramLastVerifiedFollowers = live.followersCount;
        settings.instagramLastFollowerSyncAt = now;
        await settings.save();
      }
    }

    const existing = await InstagramFollowClaim.findOne({ userId: user._id });
    if (existing?.status === "claimed") {
      return NextResponse.json(
        { error: "You have already claimed your Instagram follow bonus." },
        { status: 409 }
      );
    }

    // Preserve a lower baseline if user clicks Start again within 15 minutes right after following.
    const preserveRecentBaseline =
      existing &&
      existing.status === "pending" &&
      existing.startedAt >= recentCutoff &&
      existing.baselineFollowers <= live.followersCount;

    const baselineFollowers = preserveRecentBaseline
      ? existing.baselineFollowers
      : live.followersCount;
    const startedAt = preserveRecentBaseline ? existing.startedAt : now;

    const claim = await InstagramFollowClaim.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          email: user.email,
          phone: user.phone || "",
          ipAddress: getClientIp(req.headers),
          instagramUsername: cleanHandle || existing?.instagramUsername || "",
          baselineFollowers,
          rewardAmountInr: rewardInr,
          status: "pending",
          startedAt,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    return NextResponse.json({
      started: true,
      baselineFollowers: claim.baselineFollowers,
      startedAt: claim.startedAt,
      rewardAmountInr: rewardInr,
      instagramUsername: live.username,
    });
  } catch (err) {
    console.error("[Promo:Instagram:Start]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to check live Instagram follower count right now.",
      },
      { status: 503 }
    );
  }
}
