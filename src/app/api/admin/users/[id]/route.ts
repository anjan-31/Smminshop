import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/crypto";
import { normalizePhone } from "@/lib/sms";
import { createAuditLog } from "@/lib/settings";
import { getClientIp, isValidObjectId } from "@/lib/utils";
import {
  ApiKey,
  InstagramFollowClaim,
  Notification,
  Order,
  Transaction,
  User,
  Wallet,
  YoutubeSubscribeClaim,
} from "@/models";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }

  const user = await User.findById(id)
    .select("-passwordHash -verificationTokenHash -resetTokenHash")
    .lean();
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const [wallet, orders, transactions, apiKeys, instagramClaim, youtubeClaim] =
    await Promise.all([
      Wallet.findOne({ userId: user._id }).lean(),
      Order.find({ userId: user._id })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      Transaction.find({ userId: user._id })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      ApiKey.find({ userId: user._id })
        .select("-keyHash")
        .sort({ createdAt: -1 })
        .lean(),
      InstagramFollowClaim.findOne({ userId: user._id }).lean(),
      YoutubeSubscribeClaim.findOne({ userId: user._id }).lean(),
    ]);

  return NextResponse.json({
    user,
    wallet: wallet || {
      balance: 0,
      totalDeposited: 0,
      totalSpent: 0,
      totalRefunded: 0,
    },
    orders,
    transactions,
    apiKeys,
    instagramClaim,
    youtubeClaim,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }

  const target = await User.findById(id);
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const body = await req.json();

  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    target.name = body.name.trim().slice(0, 80);
  }

  if (typeof body.phone === "string") {
    const rawPhone = body.phone.trim();
    if (!rawPhone) {
      target.phone = undefined;
      target.phoneVerified = false;
    } else {
      const normalized = normalizePhone(rawPhone);
      if (!normalized) {
        return NextResponse.json(
          { error: "Invalid phone number format." },
          { status: 400 }
        );
      }
      const dupPhone = await User.findOne({
        phone: normalized,
        _id: { $ne: target._id },
      });
      if (dupPhone) {
        return NextResponse.json(
          { error: "This mobile number is already assigned to another user." },
          { status: 409 }
        );
      }
      target.phone = normalized;
    }
  }

  if (typeof body.phoneVerified === "boolean") {
    target.phoneVerified = body.phoneVerified;
  }

  if (typeof body.isBlocked === "boolean") {
    if (
      target._id.toString() === auth.ctx.user._id.toString() &&
      body.isBlocked
    ) {
      return NextResponse.json(
        { error: "You cannot block your own administrator account." },
        { status: 400 }
      );
    }
    target.isBlocked = body.isBlocked;
    target.blockReason = body.isBlocked
      ? String(body.blockReason || "Blocked by administrator")
      : "";
    if (body.isBlocked) {
      target.sessionVersion = (target.sessionVersion ?? 1) + 1;
    }
  }

  if (body.role === "user" || body.role === "admin") {
    if (
      target._id.toString() === auth.ctx.user._id.toString() &&
      body.role !== "admin"
    ) {
      return NextResponse.json(
        { error: "You cannot remove your own admin role." },
        { status: 400 }
      );
    }
    target.role = body.role;
  }

  if (typeof body.isVerified === "boolean") {
    target.isVerified = body.isVerified;
  }

  let passwordReset = false;
  if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
    if (body.newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }
    target.passwordHash = await hashPassword(body.newPassword);
    target.sessionVersion = (target.sessionVersion ?? 1) + 1;
    passwordReset = true;
  }

  if (body.revokeSessions === true) {
    target.sessionVersion = (target.sessionVersion ?? 1) + 1;
  }

  if (typeof body.revokeApiKeyId === "string" && isValidObjectId(body.revokeApiKeyId)) {
    await ApiKey.updateOne(
      { _id: body.revokeApiKeyId, userId: target._id },
      { $set: { isActive: false } }
    );
  }

  await target.save();

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_USER_UPDATE",
    targetType: "User",
    targetId: target._id.toString(),
    details: {
      isBlocked: target.isBlocked,
      blockReason: target.blockReason,
      role: target.role,
      isVerified: target.isVerified,
      phoneVerified: target.phoneVerified,
      passwordReset,
      revokedApiKeyId: body.revokeApiKeyId || undefined,
    },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({
    user: {
      _id: target._id,
      name: target.name,
      email: target.email,
      phone: target.phone,
      phoneVerified: target.phoneVerified,
      role: target.role,
      isBlocked: target.isBlocked,
      blockReason: target.blockReason,
      isVerified: target.isVerified,
    },
    message: "User updated successfully.",
  });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }

  if (id === auth.ctx.user._id.toString()) {
    return NextResponse.json(
      { error: "You cannot delete your own administrator account." },
      { status: 400 }
    );
  }

  const target = await User.findById(id);
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  await Promise.all([
    Wallet.deleteOne({ userId: target._id }),
    Notification.deleteMany({ userId: target._id }),
    ApiKey.deleteMany({ userId: target._id }),
    InstagramFollowClaim.deleteMany({ userId: target._id }),
    User.deleteOne({ _id: target._id }),
  ]);

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_USER_DELETE",
    targetType: "User",
    targetId: id,
    details: { deletedEmail: target.email, deletedName: target.name },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({
    deleted: true,
    message: `Deleted user account ${target.email}.`,
  });
}
