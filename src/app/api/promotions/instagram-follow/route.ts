import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import {
  DEFAULT_INSTAGRAM_URL,
  extractInstagramUsername,
  getInstagramGraphCredentials,
  isEligibleForInstagramPromo,
} from "@/lib/instagramFollow";
import { getGlobalSettings } from "@/lib/settings";
import { InstagramFollowClaim } from "@/models";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;
  const [settings, existingClaim] = await Promise.all([
    getGlobalSettings(),
    InstagramFollowClaim.findOne({ userId: user._id }).lean(),
  ]);

  const instagramUrl = settings.instagramUrl || DEFAULT_INSTAGRAM_URL;
  const instagramUsername = extractInstagramUsername(instagramUrl);
  const rewardAmountInr = Math.max(0, Number(settings.instagramFollowRewardInr ?? 5));
  const enabled = Boolean(
    settings.instagramFollowRewardEnabled !== false && rewardAmountInr > 0
  );
  const creds = getInstagramGraphCredentials(settings);
  const configured = Boolean(creds.accessToken);
  const claimed = Boolean(
    user.instagramFollowBonusClaimed || existingClaim?.status === "claimed"
  );
  const dismissed = Boolean(user.instagramFollowPopupDismissed);
  const eligible = isEligibleForInstagramPromo({ claimed });

  return NextResponse.json({
    enabled,
    configured,
    instagramUrl,
    instagramUsername,
    rewardAmountInr,
    claimed,
    dismissed,
    isNewUser: eligible,
    shouldShowPopup: enabled && !claimed && !dismissed && eligible,
    pendingClaim:
      existingClaim && existingClaim.status === "pending"
        ? {
            baselineFollowers: existingClaim.baselineFollowers,
            startedAt: existingClaim.startedAt,
            instagramUsername: existingClaim.instagramUsername || "",
          }
        : null,
  });
}
