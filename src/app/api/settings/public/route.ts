import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { getGlobalSettings } from "@/lib/settings";

export async function GET() {
  const googleAuthEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
  const razorpayKeyPresent = Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      siteName: process.env.NEXT_PUBLIC_SITE_NAME || "IndSmm Panel",
      tagline:
        "Direct INR wholesale social growth for creators, agencies & resellers",
      supportEmail: "indsmmshop@gmail.com",
      supportWhatsapp: "+91 94046 74152",
      instagramUrl: "https://www.instagram.com/indsmm.shop/",
      instagramFollowRewardEnabled: true,
      instagramFollowRewardInr: 5,
      youtubeUrl: "https://www.youtube.com/@AnjanZV/",
      youtubeSubscribeRewardEnabled: true,
      youtubeSubscribeRewardInr: 5,
      announcementBanner:
        "UPI, GPay, PhonePe, Paytm & QR wallet top-ups via Razorpay webhook verification.",
      minDepositInr: 10,
      maxDepositInr: 100000,
      depositFeePercent: 2,
      bonusPercentOnDeposit: 0,
      enabledPaymentMethods: ["upi", "gpay", "phonepe", "paytm", "qr"],
      razorpayEnabled: razorpayKeyPresent,
      googleAuthEnabled,
      demoModeEnabled: process.env.DEMO_MODE === "true",
      databaseConfigured: false,
    });
  }

  try {
    const s = await getGlobalSettings();
    return NextResponse.json({
      siteName: s.siteName,
      tagline: s.tagline,
      supportEmail: s.supportEmail,
      supportWhatsapp: s.supportWhatsapp,
      instagramUrl: s.instagramUrl || "https://www.instagram.com/indsmm.shop/",
      instagramFollowRewardEnabled: s.instagramFollowRewardEnabled ?? true,
      instagramFollowRewardInr: s.instagramFollowRewardInr ?? 5,
      youtubeUrl: s.youtubeUrl || "https://www.youtube.com/@AnjanZV/",
      youtubeSubscribeRewardEnabled: s.youtubeSubscribeRewardEnabled ?? true,
      youtubeSubscribeRewardInr: s.youtubeSubscribeRewardInr ?? 5,
      announcementBanner: s.announcementBanner,
      minDepositInr: s.minDepositInr,
      maxDepositInr: s.maxDepositInr,
      depositFeePercent: s.depositFeePercent ?? 2,
      bonusPercentOnDeposit: s.bonusPercentOnDeposit,
      upiId: s.upiId,
      qrLabel: s.qrLabel,
      enabledPaymentMethods: s.enabledPaymentMethods,
      razorpayEnabled: s.razorpayEnabled && razorpayKeyPresent,
      googleAuthEnabled,
      demoModeEnabled: s.demoModeEnabled,
      databaseConfigured: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load site configuration" },
      { status: 500 }
    );
  }
}
