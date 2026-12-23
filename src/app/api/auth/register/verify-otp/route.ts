import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import {
  generateRandomToken,
  generateReferralCode,
  safeEqual,
  sha256,
} from "@/lib/crypto";
import { connectDB, withOptionalTransaction } from "@/lib/db";
import { buildBrandedEmailHtml, sendEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rateLimit";
import { createAuditLog, getGlobalSettings } from "@/lib/settings";
import { normalizePhone } from "@/lib/sms";
import { getClientIp } from "@/lib/utils";
import { verifyRegistrationOtpSchema } from "@/lib/validation";
import { PendingRegistration, Referral, User, Wallet } from "@/models";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`auth:verify-otp:${ip}`, 20, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts. Try again shortly." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = verifyRegistrationOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid OTP" },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhone(parsed.data.phone);
    if (!normalizedPhone) {
      return NextResponse.json(
        { error: "Invalid mobile number." },
        { status: 400 }
      );
    }

    await connectDB();

    const pending = await PendingRegistration.findOne({ phone: normalizedPhone });
    if (!pending || pending.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "OTP has expired or not found. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (pending.attempts >= 5) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      return NextResponse.json(
        { error: "Too many wrong OTP attempts. Please request a new OTP." },
        { status: 429 }
      );
    }

    const expectedHash = sha256(`${normalizedPhone}:${parsed.data.otp}`);
    if (!safeEqual(expectedHash, pending.otpHash)) {
      pending.attempts += 1;
      await pending.save();
      return NextResponse.json(
        {
          error: `Incorrect OTP. ${Math.max(
            0,
            5 - pending.attempts
          )} attempt(s) remaining.`,
        },
        { status: 400 }
      );
    }

    const [dupEmail, dupPhone] = await Promise.all([
      User.findOne({ email: pending.email }),
      User.findOne({ phone: pending.phone }),
    ]);
    if (dupEmail || dupPhone) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      return NextResponse.json(
        { error: "An account with this email or mobile number already exists." },
        { status: 409 }
      );
    }

    const settings = await getGlobalSettings();
    const rawVerifyToken = generateRandomToken(32);
    const verifyHash = sha256(rawVerifyToken);
    const ownRefCode = generateReferralCode(pending.name);

    const createdUser = await withOptionalTransaction(async (session) => {
      const [user] = await User.create(
        [
          {
            name: pending.name,
            email: pending.email,
            phone: pending.phone,
            phoneVerified: pending.deliveryChannel !== "email",
            passwordHash: pending.passwordHash,
            role: "user",
            isVerified: pending.deliveryChannel === "email",
            verificationTokenHash: verifyHash,
            verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            isBlocked: false,
            referralCode: ownRefCode,
            referredBy: pending.referredBy || undefined,
            lastLoginAt: new Date(),
          },
        ],
        { session: session ?? undefined }
      );

      await Wallet.create(
        [
          {
            userId: user._id,
            balance: 0,
            currency: "INR",
          },
        ],
        { session: session ?? undefined }
      );

      if (pending.referredBy) {
        await Referral.create(
          [
            {
              referrerId: pending.referredBy,
              referredUserId: user._id,
              referralCode: pending.referralCode,
              commissionPercent: settings.referralCommissionPercent,
              status: "pending",
            },
          ],
          { session: session ?? undefined }
        );
      }

      await PendingRegistration.deleteOne({ _id: pending._id }).session(
        session ?? null
      );

      return user;
    });

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() || req.nextUrl.origin;
    const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(
      rawVerifyToken
    )}`;

    await sendEmail({
      to: createdUser.email,
      subject: `Welcome to ${settings.siteName} — Verify your email`,
      html: buildBrandedEmailHtml({
        siteName: settings.siteName,
        title: "Account Created & Phone Verified",
        greeting: `Welcome ${createdUser.name}!`,
        bodyHtml:
          "<p>Your mobile number has been verified and your account is now active. Optionally click below to verify your email address for instant password recovery and alerts.</p>",
        ctaLabel: "Verify Email Address",
        ctaUrl: verifyUrl,
      }),
    });

    await setSessionCookie(createdUser);
    await createAuditLog({
      actorId: createdUser._id,
      actorEmail: createdUser.email,
      actorRole: createdUser.role,
      action: "USER_REGISTER_OTP_VERIFIED",
      targetType: "User",
      targetId: createdUser._id.toString(),
      details: { phone: createdUser.phone },
      ipAddress: ip,
    });

    return NextResponse.json(
      {
        user: {
          id: createdUser._id.toString(),
          name: createdUser.name,
          email: createdUser.email,
          phone: createdUser.phone,
          phoneVerified: Boolean(createdUser.phoneVerified),
          role: createdUser.role,
          isVerified: createdUser.isVerified,
          referralCode: createdUser.referralCode,
        },
        message: "Account created with mobile number! Welcome to IND SMM.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Auth:VerifyOtp]", err);
    return NextResponse.json(
      { error: "Unable to verify OTP and create account." },
      { status: 500 }
    );
  }
}
