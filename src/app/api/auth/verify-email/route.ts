import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { generateRandomToken, sha256 } from "@/lib/crypto";
import { connectDB } from "@/lib/db";
import { buildBrandedEmailHtml, sendEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rateLimit";
import { getGlobalSettings } from "@/lib/settings";
import { User } from "@/models";

async function verifyToken(rawToken: string) {
  await connectDB();
  const hash = sha256(rawToken);
  const user = await User.findOne({
    verificationTokenHash: hash,
    verificationExpires: { $gt: new Date() },
  });

  if (!user) {
    return null;
  }

  user.isVerified = true;
  user.verificationTokenHash = undefined;
  user.verificationExpires = undefined;
  await user.save();
  return user;
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim();
  if (!token) {
    return NextResponse.json(
      { error: "Verification token is missing" },
      { status: 400 }
    );
  }

  const user = await verifyToken(token);
  if (!user) {
    return NextResponse.json(
      { error: "Verification link is invalid or has expired." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Your email address has been verified!",
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body?.token) {
      const user = await verifyToken(String(body.token));
      if (!user) {
        return NextResponse.json(
          { error: "Verification link is invalid or has expired." },
          { status: 400 }
        );
      }
      return NextResponse.json({
        ok: true,
        message: "Email verified successfully!",
      });
    }

    if (body?.action === "resend") {
      const auth = await requireUser();
      if (!auth.ok) return auth.response;

      const { user } = auth.ctx;
      if (user.isVerified) {
        return NextResponse.json({ message: "Your email is already verified." });
      }

      const limit = checkRateLimit(
        `auth:verify-resend:${user._id.toString()}`,
        3,
        10 * 60_000
      );
      if (!limit.allowed) {
        return NextResponse.json(
          { error: "Please wait a few minutes before requesting another email." },
          { status: 429 }
        );
      }

      const rawToken = generateRandomToken(32);
      user.verificationTokenHash = sha256(rawToken);
      user.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await user.save();

      const settings = await getGlobalSettings();
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL?.trim() || req.nextUrl.origin;
      const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(
        rawToken
      )}`;

      const sent = await sendEmail(
        {
          to: user.email,
          subject: `Verify your ${settings.siteName} email`,
          html: buildBrandedEmailHtml({
            siteName: settings.siteName,
            title: "Email Verification",
            greeting: `Hi ${user.name},`,
            bodyHtml: "<p>Click the button below to verify your email address.</p>",
            ctaLabel: "Verify Email",
            ctaUrl: verifyUrl,
          }),
        },
        { force: true }
      );

      if (!sent.sent) {
        return NextResponse.json(
          {
            error:
              sent.reason === "SMTP credentials not configured"
                ? "SMTP is not configured on the server yet. Ask an admin to configure Email Settings."
                : "Could not send verification email.",
          },
          { status: 503 }
        );
      }

      return NextResponse.json({
        ok: true,
        message: "Verification link sent to your email address.",
      });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (err) {
    console.error("[Auth:VerifyEmail]", err);
    return NextResponse.json(
      { error: "Unable to process email verification." },
      { status: 500 }
    );
  }
}
