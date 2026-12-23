import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { createAuditLog } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { providerSchema } from "@/lib/validation";
import { Provider } from "@/models";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const providers = await Provider.find({})
    .select("-apiKeyEncrypted")
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({ providers });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = providerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid provider fields" },
        { status: 400 }
      );
    }

    if (!parsed.data.apiKey) {
      return NextResponse.json(
        { error: "Provider API key is required when adding a provider." },
        { status: 400 }
      );
    }

    const rawKey = parsed.data.apiKey;
    const provider = await Provider.create({
      name: parsed.data.name,
      apiUrl: parsed.data.apiUrl,
      apiKeyEncrypted: encryptSecret(rawKey),
      apiKeyHint: `${rawKey.slice(0, 4)}••••${rawKey.slice(-4)}`,
      currency: parsed.data.currency,
      isActive: parsed.data.isActive,
      autoSyncServices: parsed.data.autoSyncServices,
      priceMultiplier: parsed.data.priceMultiplier,
      syncIntervalMinutes: parsed.data.syncIntervalMinutes,
      targetPlatform: parsed.data.targetPlatform,
      syncOnlyExisting: parsed.data.syncOnlyExisting,
      notes: parsed.data.notes,
    });

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_PROVIDER_CREATE",
      targetType: "Provider",
      targetId: provider._id.toString(),
      details: { name: provider.name, apiUrl: provider.apiUrl },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json(
      {
        provider: {
          _id: provider._id,
          name: provider.name,
          apiUrl: provider.apiUrl,
          apiKeyHint: provider.apiKeyHint,
          balance: provider.balance,
          currency: provider.currency,
          isActive: provider.isActive,
          lastStatus: provider.lastStatus,
          notes: provider.notes,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Admin:Providers:POST]", err);
    return NextResponse.json(
      { error: "Unable to create provider." },
      { status: 500 }
    );
  }
}
