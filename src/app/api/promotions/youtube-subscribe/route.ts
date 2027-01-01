import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import {
  getYoutubeCredentials,
  isEligibleForYoutubePromo,
} from "@/lib/youtubeSubscribe";
import { getGlobalSettings } from "@/lib/settings";
import { Order, YoutubeSubscribeClaim } from "@/models";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;
  const [settings, existingClaim, orderCount] = await Promise.all([
    getGlobalSettings(),
    YoutubeSubscribeClaim.findOne({ userId: user._id }).lean(),
    Order.countDocuments({
      userId: user._id,
      status: { $nin: ["Cancelled", "Refunded"] },
    }),
  ]);
  const hasPlacedOrder = orderCount >= 1;

  const creds = getYoutubeCredentials(settings);
  const rewardAmountInr = Math.max(
    0,
    Number(settings.youtubeSubscribeRewardInr ?? 5)
  );
  const enabled = Boolean(
    settings.youtubeSubscribeRewardEnabled !== false && rewardAmountInr > 0
  );
  const configured =
    creds.verificationMode === "oauth_subscription"
      ? creds.oauthConfigured && Boolean(creds.channelId)
      : Boolean(creds.apiKey && creds.channelId);

  const claimed = Boolean(
    user.youtubeSubscribeBonusClaimed || existingClaim?.status === "claimed"
  );
  const dismissed = Boolean(user.youtubeSubscribePopupDismissed);
  const eligible = isEligibleForYoutubePromo({ claimed });

  return NextResponse.json({
    enabled,
    configured,
    verificationMode: creds.verificationMode,
    youtubeUrl: creds.channelUrl,
    youtubeHandle: creds.handle,
    youtubeChannelId: creds.channelId,
    rewardAmountInr,
    claimed,
    dismissed,
    isNewUser: eligible,
    hasPlacedOrder,
    shouldShowPopup: enabled && !claimed && !dismissed && eligible && hasPlacedOrder,
    pendingClaim:
      existingClaim && existingClaim.status === "pending"
        ? {
            baselineSubscribers: existingClaim.baselineSubscribers,
            startedAt: existingClaim.startedAt,
            youtubeChannelId: existingClaim.youtubeChannelId,
          }
        : null,
  });
}
