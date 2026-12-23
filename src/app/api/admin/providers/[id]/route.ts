import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { createAuditLog } from "@/lib/settings";
import { getClientIp, isValidObjectId } from "@/lib/utils";
import { providerSchema } from "@/lib/validation";
import { Provider, Service } from "@/models";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid provider ID" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = providerSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update" },
      { status: 400 }
    );
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  delete updateData.apiKey;
  if (parsed.data.apiKey && parsed.data.apiKey.trim()) {
    const key = parsed.data.apiKey.trim();
    updateData.apiKeyEncrypted = encryptSecret(key);
    updateData.apiKeyHint = `${key.slice(0, 4)}••••${key.slice(-4)}`;
  }

  const provider = await Provider.findByIdAndUpdate(
    id,
    { $set: updateData },
    { new: true }
  ).select("-apiKeyEncrypted");

  if (!provider) {
    return NextResponse.json({ error: "Provider not found" }, { status: 404 });
  }

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_PROVIDER_UPDATE",
    targetType: "Provider",
    targetId: id,
    details: { name: provider.name, isActive: provider.isActive },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({ provider });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid provider ID" }, { status: 400 });
  }

  await Service.updateMany(
    { providerId: id },
    { $set: { providerId: null, providerServiceId: "" } }
  );

  const deleted = await Provider.findByIdAndDelete(id);
  if (!deleted) {
    return NextResponse.json({ error: "Provider not found" }, { status: 404 });
  }

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_PROVIDER_DELETE",
    targetType: "Provider",
    targetId: id,
    details: { name: deleted.name },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({ ok: true });
}
