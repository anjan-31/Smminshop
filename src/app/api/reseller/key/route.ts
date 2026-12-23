import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { generateRandomToken, sha256 } from "@/lib/crypto";
import { createAuditLog, getGlobalSettings } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { ApiKey } from "@/models";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const [record, settings] = await Promise.all([
    ApiKey.findOne({ userId: auth.ctx.user._id }).lean(),
    getGlobalSettings(),
  ]);

  return NextResponse.json({
    resellerApiEnabled: settings.resellerApiEnabled,
    apiKey: record
      ? {
          keyPrefix: record.keyPrefix,
          rateLimitPerMinute: record.rateLimitPerMinute,
          totalRequests: record.totalRequests,
          lastUsedAt: record.lastUsedAt,
          isActive: record.isActive,
          usageLogs: [...(record.usageLogs || [])].reverse().slice(0, 30),
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
        }
      : null,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const settings = await getGlobalSettings();
  const rawKey = `indsmm_${generateRandomToken(24)}`;
  const keyHash = sha256(rawKey);
  const keyPrefix = `${rawKey.slice(0, 14)}...${rawKey.slice(-4)}`;

  const existing = await ApiKey.findOne({ userId: auth.ctx.user._id });
  const record = await ApiKey.findOneAndUpdate(
    { userId: auth.ctx.user._id },
    {
      $set: {
        keyHash,
        keyPrefix,
        isActive: true,
        rateLimitPerMinute:
          existing?.rateLimitPerMinute || settings.defaultApiRateLimitPerMin,
      },
      $setOnInsert: {
        totalRequests: 0,
        usageLogs: [],
      },
    },
    { upsert: true, new: true }
  );

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: existing ? "API_KEY_REGENERATED" : "API_KEY_GENERATED",
    targetType: "ApiKey",
    targetId: record._id.toString(),
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({
    rawKey,
    apiKey: {
      keyPrefix: record.keyPrefix,
      rateLimitPerMinute: record.rateLimitPerMinute,
      totalRequests: record.totalRequests,
      isActive: record.isActive,
    },
    message:
      "New API key generated. Copy it now — for security, the full secret is only shown once.",
  });
}
