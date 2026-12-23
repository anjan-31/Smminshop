import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { getGlobalSettings } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import {
  ACTIVE_YT_CLAIM_WINDOW_MS,
  fetchOfficialYoutubeChannelStats,
  getYoutubeCredentials,
} from "@/lib/youtubeSubscribe";
import { YoutubeSubscribeClaim } from "@/models";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;
  const rl = checkRateLimit(`yt-sub-start:${user._id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a minute and retry." },
      { status: 429 }
    );
  }

  try {
    const settings = await getGlobalSettings();
    const rewardInr = Math.max(0, Number(settings.youtubeSubscribeRewardInr ?? 5));
    if (settings.youtubeSubscribeRewardEnabled === false || rewardInr <= 0) {
      return NextResponse.json(
        { error: "YouTube subscribe reward promotion is currently paused." },
        { status: 400 }
      );
    }

    if (user.youtubeSubscribeBonusClaimed) {
      return NextResponse.json(
        { error: "You have already claimed your YouTube subscribe bonus." },
        { status: 409 }
      );
    }

    if (user.phone) {
      const phoneClaim = await YoutubeSubscribeClaim.findOne({
        phone: user.phone,
        status: "claimed",
      });
      if (phoneClaim) {
        return NextResponse.json(
          { error: "This mobile number has already claimed the YouTube bonus." },
          { status: 409 }
        );
      }
    }

    const creds = getYoutubeCredentials(settings);
    const now = new Date();
    const recentCutoff = new Date(Date.now() - ACTIVE_YT_CLAIM_WINDOW_MS);
    const existing = await YoutubeSubscribeClaim.findOne({ userId: user._id });

    if (existing?.status === "claimed") {
      return NextResponse.json(
        { error: "You have already claimed your YouTube subscribe bonus." },
        { status: 409 }
      );
    }

    let baselineSubscribers = 0;

    if (creds.verificationMode === "channel_count") {
      if (!creds.apiKey) {
        return NextResponse.json(
          {
            notConfigured: true,
            error:
              "YouTube Data API key is missing in Admin Settings or switch to Google OAuth Subscription mode.",
          },
          { status: 503 }
        );
      }

      const live = await fetchOfficialYoutubeChannelStats({
        apiKey: creds.apiKey,
        channelId: creds.channelId,
        handle: creds.handle,
      });

      if (
        settings.youtubeLastVerifiedSubscribers == null ||
        live.subscriberCount < settings.youtubeLastVerifiedSubscribers
      ) {
        const activePendingCount = await YoutubeSubscribeClaim.countDocuments({
          status: "pending",
          userId: { $ne: user._id },
          startedAt: { $gte: recentCutoff },
        });
        if (
          settings.youtubeLastVerifiedSubscribers == null ||
          activePendingCount === 0
        ) {
          settings.youtubeLastVerifiedSubscribers = live.subscriberCount;
          settings.youtubeLastSubscriberSyncAt = now;
          await settings.save();
        }
      }

      const preserveRecent =
        existing &&
        existing.status === "pending" &&
        existing.startedAt >= recentCutoff &&
        existing.baselineSubscribers <= live.subscriberCount;

      baselineSubscribers = preserveRecent
        ? existing.baselineSubscribers
        : live.subscriberCount;
    } else if (!creds.oauthConfigured) {
      return NextResponse.json(
        {
          notConfigured: true,
          error: "Google OAuth credentials are not configured on the server.",
        },
        { status: 503 }
      );
    }

    const startedAt =
      existing && existing.status === "pending" && existing.startedAt >= recentCutoff
        ? existing.startedAt
        : now;

    const claim = await YoutubeSubscribeClaim.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          email: user.email,
          phone: user.phone || "",
          ipAddress: getClientIp(req.headers),
          youtubeChannelId: creds.channelId,
          youtubeHandle: creds.handle,
          verificationMethod: creds.verificationMode,
          baselineSubscribers,
          rewardAmountInr: rewardInr,
          status: "pending",
          startedAt,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    return NextResponse.json({
      started: true,
      verificationMode: creds.verificationMode,
      baselineSubscribers: claim.baselineSubscribers,
      startedAt: claim.startedAt,
      rewardAmountInr: rewardInr,
      youtubeHandle: creds.handle,
    });
  } catch (err) {
    console.error("[Promo:Youtube:Start]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to initialize YouTube subscribe verification.",
      },
      { status: 503 }
    );
  }
}
