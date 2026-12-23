import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAuditLog } from "@/lib/settings";
import { getClientIp, isValidObjectId } from "@/lib/utils";
import { serviceSchema } from "@/lib/validation";
import { Service } from "@/models";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = serviceSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const updateData = {
    ...parsed.data,
    ...(parsed.data.providerId === "" ? { providerId: null } : {}),
  };

  const service = await Service.findByIdAndUpdate(
    id,
    { $set: updateData },
    { new: true }
  );
  if (!service) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_SERVICE_UPDATE",
    targetType: "Service",
    targetId: id,
    details: { serviceId: service.serviceId, status: service.status },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({ service });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
  }

  const deleted = await Service.findByIdAndDelete(id);
  if (!deleted) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_SERVICE_DELETE",
    targetType: "Service",
    targetId: id,
    details: { serviceId: deleted.serviceId, name: deleted.name },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({ ok: true });
}
