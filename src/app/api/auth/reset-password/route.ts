import { NextRequest, NextResponse } from "next/server";
import { hashPassword, sha256 } from "@/lib/crypto";
import { connectDB } from "@/lib/db";
import { createAuditLog } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { resetPasswordSchema } from "@/lib/validation";
import { User } from "@/models";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    await connectDB();
    const tokenHash = sha256(parsed.data.token);
    const user = await User.findOne({
      resetTokenHash: tokenHash,
      resetExpires: { $gt: new Date() },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    user.passwordHash = await hashPassword(parsed.data.password);
    user.resetTokenHash = undefined;
    user.resetExpires = undefined;
    user.sessionVersion = (user.sessionVersion ?? 1) + 1;
    await user.save();

    await createAuditLog({
      actorId: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "USER_PASSWORD_RESET",
      targetType: "User",
      targetId: user._id.toString(),
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    console.error("[Auth:ResetPassword]", err);
    return NextResponse.json(
      { error: "Failed to reset password." },
      { status: 500 }
    );
  }
}
