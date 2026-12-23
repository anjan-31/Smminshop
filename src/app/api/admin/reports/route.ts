import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAuditLog } from "@/lib/settings";
import { getClientIp, isValidObjectId } from "@/lib/utils";
import {
  ApiKey,
  AuditLog,
  InstagramFollowClaim,
  Order,
  Referral,
  Transaction,
  YoutubeSubscribeClaim,
} from "@/models";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const [
    byPlatform,
    topServices,
    paymentBreakdown,
    auditLogs,
    instagramClaims,
    youtubeClaims,
    referrals,
    apiKeys,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $nin: ["Cancelled", "Refunded"] } } },
      {
        $group: {
          _id: "$platform",
          orders: { $sum: 1 },
          revenue: { $sum: "$totalPrice" },
          units: { $sum: "$quantity" },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $nin: ["Cancelled", "Refunded"] } } },
      {
        $group: {
          _id: "$serviceName",
          serviceId: { $first: "$publicServiceId" },
          orders: { $sum: 1 },
          revenue: { $sum: "$totalPrice" },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
    ]),
    Transaction.aggregate([
      { $match: { type: "deposit", status: "completed" } },
      {
        $group: {
          _id: "$paymentMethod",
          count: { $sum: 1 },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { total: -1 } },
    ]),
    AuditLog.find({}).sort({ createdAt: -1 }).limit(60).lean(),
    InstagramFollowClaim.find({})
      .populate("userId", "name email")
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean(),
    YoutubeSubscribeClaim.find({})
      .populate("userId", "name email")
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean(),
    Referral.find({})
      .populate("referrerId", "name email")
      .populate("referredUserId", "name email")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    ApiKey.find({})
      .select("-keyHash")
      .populate("userId", "name email")
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean(),
  ]);

  return NextResponse.json({
    byPlatform,
    topServices,
    paymentBreakdown,
    auditLogs,
    instagramClaims,
    youtubeClaims,
    referrals,
    apiKeys,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const keyId = String(body?.apiKeyId || "");
  if (!isValidObjectId(keyId)) {
    return NextResponse.json({ error: "Invalid API key ID" }, { status: 400 });
  }

  const nextActive = Boolean(body?.isActive);
  const updated = await ApiKey.findByIdAndUpdate(
    keyId,
    { $set: { isActive: nextActive } },
    { returnDocument: "after" }
  );
  if (!updated) {
    return NextResponse.json({ error: "API key not found" }, { status: 404 });
  }

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: nextActive ? "ADMIN_API_KEY_ENABLE" : "ADMIN_API_KEY_REVOKE",
    targetType: "ApiKey",
    targetId: keyId,
    details: { keyPrefix: updated.keyPrefix, isActive: nextActive },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({
    ok: true,
    isActive: updated.isActive,
    message: nextActive ? "API key re-enabled" : "API key revoked",
  });
}
