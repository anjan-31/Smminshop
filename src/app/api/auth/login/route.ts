import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie, ensureWalletForUser } from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { connectDB } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { createAuditLog } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { loginSchema } from "@/lib/validation";
import { User } from "@/models";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`auth:login:${ip}`, 20, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findOne({ email: parsed.data.email });
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.isBlocked) {
      return NextResponse.json(
        {
          error: user.blockReason
            ? `Account blocked: ${user.blockReason}`
            : "Your account has been suspended. Please contact support.",
        },
        { status: 403 }
      );
    }

    user.lastLoginAt = new Date();
    if (!user.instagramFollowBonusClaimed) {
      user.instagramFollowPopupDismissed = false;
    }
    if (!user.youtubeSubscribeBonusClaimed) {
      user.youtubeSubscribePopupDismissed = false;
    }
    await user.save();

    const wallet = await ensureWalletForUser(user._id);
    await setSessionCookie(user);

    await createAuditLog({
      actorId: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "USER_LOGIN",
      targetType: "User",
      targetId: user._id.toString(),
      ipAddress: ip,
    });

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        referralCode: user.referralCode,
      },
      wallet: {
        balance: wallet.balance,
        currency: wallet.currency,
      },
    });
  } catch (err) {
    console.error("[Auth:Login]", err);
    return NextResponse.json(
      { error: "Login failed. Please verify database connectivity." },
      { status: 500 }
    );
  }
}
