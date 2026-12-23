import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { syncProviderCatalog } from "@/lib/providerServiceSync";
import { createAuditLog } from "@/lib/settings";
import { getClientIp, isValidObjectId } from "@/lib/utils";
import { Provider } from "@/models";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid provider ID" }, { status: 400 });
  }

  const provider = await Provider.findById(id);
  if (!provider) {
    return NextResponse.json({ error: "Provider not found" }, { status: 404 });
  }

  try {
    const result = await syncProviderCatalog(provider);

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_PROVIDER_SYNC_SERVICES",
      targetType: "Provider",
      targetId: id,
      details: {
        name: provider.name,
        multiplier: result.multiplier,
        totalRemote: result.totalRemote,
        created: result.created,
        updated: result.updated,
        disabled: result.disabled,
      },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({
      ok: true,
      result,
      message: `Synced ${result.totalRemote} services at ${result.multiplier}x (+${result.created} added, ${result.updated} updated, ${result.disabled} disabled).`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to sync provider services";
    await Provider.findByIdAndUpdate(id, {
      lastServiceSyncStatus: `Error: ${msg.slice(0, 140)}`,
      serviceSyncLockedUntil: null,
    }).catch(() => undefined);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
