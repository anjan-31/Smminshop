import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAuditLog } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { couponSchema } from "@/lib/validation";
import { Coupon } from "@/models";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = couponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid coupon data" },
        { status: 400 }
      );
    }

    const exists = await Coupon.findOne({ code: parsed.data.code });
    if (exists) {
      return NextResponse.json(
        { error: `Coupon code ${parsed.data.code} already exists.` },
        { status: 409 }
      );
    }

    const coupon = await Coupon.create({
      ...parsed.data,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
    });

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_COUPON_CREATE",
      targetType: "Coupon",
      targetId: coupon._id.toString(),
      details: { code: coupon.code, discountValue: coupon.discountValue },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    console.error("[Admin:Coupons:POST]", err);
    return NextResponse.json(
      { error: "Unable to create coupon." },
      { status: 500 }
    );
  }
}
