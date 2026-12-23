import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hashPassword, sha256 } from "@/lib/crypto";
import { connectDB } from "@/lib/db";
import { buildBrandedEmailHtml, sendEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rateLimit";
import { getGlobalSettings } from "@/lib/settings";
import { maskPhone, normalizePhone, sendPhoneOtpSms } from "@/lib/sms";
import { getClientIp } from "@/lib/utils";
import { registerSchema } from "@/lib/validation";
import { PendingRegistration, User } from "@/models";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`auth:send-otp:${ip}`, 12, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhone(parsed.data.phone);
    if (!normalizedPhone) {
      return NextResponse.json(
        {
          error:
            "Enter a valid 10-digit Indian mobile number or international number with country code.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const { name, email, password, referralCode } = parsed.data;
    const [existingEmail, existingPhone] = await Promise.all([
      User.findOne({ email }),
      User.findOne({ phone: normalizedPhone }),
    ]);

    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    if (existingPhone) {
      return NextResponse.json(
        { error: "An account with this mobile number already exists." },
        { status: 409 }
      );
    }

    // Enforce 30-second cooldown per phone number
    const existingPending = await PendingRegistration.findOne({
      phone: normalizedPhone,
    });
    if (
      existingPending &&
      Date.now() - existingPending.lastSentAt.getTime() < 30_000
    ) {
      const waitSec = Math.ceil(
        (30_000 - (Date.now() - existingPending.lastSentAt.getTime())) / 1000
      );
      return NextResponse.json(
        { error: `Please wait ${waitSec}s before requesting another OTP.` },
        { status: 429 }
      );
    }

    let referrerId = null;
    if (referralCode) {
      const refUser = await User.findOne({
        referralCode: referralCode.trim().toUpperCase(),
        isBlocked: false,
      });
      if (refUser) referrerId = refUser._id;
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const passwordHash = await hashPassword(password);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await PendingRegistration.findOneAndUpdate(
      { phone: normalizedPhone },
      {
        $set: {
          name,
          email,
          phone: normalizedPhone,
          passwordHash,
          referralCode: referralCode.trim().toUpperCase(),
          referredBy: referrerId,
          otpHash: sha256(`${normalizedPhone}:${otp}`),
          attempts: 0,
          lastSentAt: new Date(),
          expiresAt,
        },
      },
      { upsert: true, new: true }
    );

    const smsResult = await sendPhoneOtpSms({ phone: normalizedPhone, otp });
    let deliveryChannel: "sms" | "email" = "sms";
    let mailSent = false;

    if (!smsResult.sent && !smsResult.devOtp) {
      const settings = await getGlobalSettings();
      const emailRes = await sendEmail(
        {
          to: email,
          subject: `[${settings.siteName}] Your Account Verification OTP: ${otp}`,
          html: buildBrandedEmailHtml({
            siteName: settings.siteName,
            title: "Verify Your Account & Mobile Number",
            greeting: `Hi ${name},`,
            bodyHtml: `<p>Use the 6-digit OTP below to confirm your mobile number (<strong>${normalizedPhone}</strong>) and activate your account:</p><p style="font-size:26px;font-weight:800;letter-spacing:4px;color:#0f172a;margin:14px 0;">${otp}</p><p>This code expires in 10 minutes.</p>`,
          }),
        },
        { force: true }
      );
      if (emailRes.sent) {
        deliveryChannel = "email";
        mailSent = true;
      } else {
        return NextResponse.json(
          {
            error:
              smsResult.reason ||
              emailRes.reason ||
              "Unable to deliver verification OTP right now.",
          },
          { status: 503 }
        );
      }
    }

    if (deliveryChannel !== "sms") {
      await PendingRegistration.updateOne(
        { phone: normalizedPhone },
        { $set: { deliveryChannel } }
      );
    }

    return NextResponse.json({
      ok: true,
      phone: normalizedPhone,
      maskedPhone: maskPhone(normalizedPhone),
      deliveryChannel,
      ...(smsResult.devOtp ? { devOtpPreview: smsResult.devOtp } : {}),
      message: smsResult.sent
        ? `6-digit verification OTP sent to ${maskPhone(normalizedPhone)}.`
        : mailSent
          ? `6-digit verification OTP sent to ${email} to confirm your mobile number (${maskPhone(normalizedPhone)}).`
          : `Local dev mode (no SMS key set): use OTP ${smsResult.devOtp} to complete verification.`,
    });
  } catch (err) {
    console.error("[Auth:SendOtp]", err);
    return NextResponse.json(
      { error: "Unable to send OTP right now. Please check database connectivity." },
      { status: 500 }
    );
  }
}
