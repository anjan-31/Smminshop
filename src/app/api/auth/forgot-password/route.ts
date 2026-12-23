import { NextRequest, NextResponse } from "next/server";
import { generateRandomToken, sha256 } from "@/lib/crypto";
import { connectDB } from "@/lib/db";
import { buildBrandedEmailHtml, sendEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rateLimit";
import { getGlobalSettings } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { forgotPasswordSchema } from "@/lib/validation";
import { User } from "@/models";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`auth:forgot:${ip}`, 5, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many password reset requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findOne({ email: parsed.data.email });

    if (user && !user.isBlocked) {
      const rawToken = generateRandomToken(32);
      user.resetTokenHash = sha256(rawToken);
      user.resetExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const settings = await getGlobalSettings();
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL?.trim() || req.nextUrl.origin;
      const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(
        rawToken
      )}`;

      await sendEmail(
        {
          to: user.email,
          subject: `Reset your ${settings.siteName} password`,
          html: buildBrandedEmailHtml({
            siteName: settings.siteName,
            title: "Password Reset Request",
            greeting: `Hi ${user.name},`,
            bodyHtml:
              "<p>We received a request to reset your password. This link expires in 1 hour.</p>",
            ctaLabel: "Reset Password",
            ctaUrl: resetUrl,
          }),
        },
        { force: true }
      );
    }

    return NextResponse.json({
      message:
        "If an account exists with that email, a password reset link has been sent.",
    });
  } catch (err) {
    console.error("[Auth:ForgotPassword]", err);
    return NextResponse.json(
      { error: "Unable to process request." },
      { status: 500 }
    );
  }
}
