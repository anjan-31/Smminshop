import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAuditLog } from "@/lib/settings";
import { getClientIp, isValidObjectId } from "@/lib/utils";
import { couponSchema } from "@/lib/validation";
import { Coupon } from "@/models";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid coupon ID" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = couponSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid coupon update" },
      { status: 400 }
    );
  }

  const updateData = {
    ...parsed.data,
    ...(parsed.data.expiresAt !== undefined
      ? {
          expiresAt: parsed.data.expiresAt
            ? new Date(parsed.data.expiresAt)
            : null,
        }
      : {}),
  };

  const coupon = await Coupon.findByIdAndUpdate(
    id,
    { $set: updateData },
    { new: true }
  );
  if (!coupon) {
    return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
  }

  return NextResponse.json({ coupon });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid coupon ID" }, { status: 400 });
  }

  const deleted = await Coupon.findByIdAndDelete(id);
  if (!deleted) {
    return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
  }

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_COUPON_DELETE",
    targetType: "Coupon",
    targetId: id,
    details: { code: deleted.code },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({ ok: true });
}
