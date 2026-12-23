import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAuditLog } from "@/lib/settings";
import { getClientIp, isValidObjectId } from "@/lib/utils";
import { categorySchema } from "@/lib/validation";
import { Category, Service } from "@/models";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = categorySchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category update" },
      { status: 400 }
    );
  }

  const category = await Category.findByIdAndUpdate(
    id,
    { $set: parsed.data },
    { new: true }
  );
  if (!category) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_CATEGORY_UPDATE",
    targetType: "Category",
    targetId: id,
    details: parsed.data,
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({ category });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
  }

  const linkedServices = await Service.countDocuments({ categoryId: id });
  if (linkedServices > 0) {
    return NextResponse.json(
      {
        error: `Cannot delete category while ${linkedServices} service(s) belong to it. Reassign or delete those services first.`,
      },
      { status: 400 }
    );
  }

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_CATEGORY_DELETE",
    targetType: "Category",
    targetId: id,
    details: { name: deleted.name },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({ ok: true });
}
