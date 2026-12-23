import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGlobalSettings } from "@/lib/settings";
import { Referral } from "@/models";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const [referrals, settings] = await Promise.all([
    Referral.find({ referrerId: auth.ctx.user._id })
      .populate("referredUserId", "name email createdAt")
      .sort({ createdAt: -1 })
      .lean(),
    getGlobalSettings(),
  ]);

  const totalEarned = referrals.reduce(
    (sum, r) => sum + (r.status === "credited" ? r.totalRewardEarned : 0),
    0
  );

  return NextResponse.json({
    referralCode: auth.ctx.user.referralCode,
    commissionPercent: settings.referralCommissionPercent,
    minReferralDepositInr: settings.minReferralDepositInr,
    totalEarned,
    referrals,
  });
}
