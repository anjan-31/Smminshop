import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { calculateOrderPrice, formatInr } from "@/lib/utils";
import { Coupon, Order, Service } from "@/models";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const { code, serviceId, quantity } = await req.json();
    if (!code || !serviceId || !quantity) {
      return NextResponse.json(
        { error: "Coupon code, service, and quantity are required." },
        { status: 400 }
      );
    }

    const service = /^\d+$/.test(String(serviceId))
      ? await Service.findOne({ serviceId: Number(serviceId) })
      : await Service.findById(String(serviceId));

    if (!service) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    const cleanCode = String(code).trim().toUpperCase();
    let coupon = await Coupon.findOne({ code: cleanCode, isActive: true });

    if (!coupon && cleanCode === "WELCOME10") {
      coupon = await Coupon.findOneAndUpdate(
        { code: "WELCOME10" },
        {
          $set: {
            code: "WELCOME10",
            description: "10% instant discount on your first SMM order (up to ₹200)",
            discountType: "percentage",
            discountValue: 10,
            minOrderAmount: 20,
            maxDiscountAmount: 200,
            maxUses: 0,
            perUserLimit: 1,
            newUsersOnly: false,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );
    }

    // Force old users to be eligible too: existing DB records may still have
    // newUsersOnly = true from before. Fix it on every WELCOME10 validation.
    if (cleanCode === "WELCOME10" && coupon && coupon.newUsersOnly === true) {
      await Coupon.updateOne({ _id: coupon._id }, { $set: { newUsersOnly: false } });
      coupon = await Coupon.findOne({ code: cleanCode, isActive: true });
    }

    if (!coupon) {
      return NextResponse.json(
        { error: "Invalid or inactive coupon code." },
        { status: 404 }
      );
    }

    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "This coupon has expired." }, { status: 400 });
    }
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json(
        { error: "Coupon usage limit reached." },
        { status: 400 }
      );
    }

    const userUsage = coupon.usedBy.find(
      (u) => u.userId.toString() === auth.ctx.user._id.toString()
    );
    if (userUsage && userUsage.count >= coupon.perUserLimit) {
      return NextResponse.json(
        { error: "You have already used this coupon." },
        { status: 400 }
      );
    }

    if (coupon.newUsersOnly) {
      const priorOrders = await Order.countDocuments({
        userId: auth.ctx.user._id,
      });
      if (priorOrders > 0) {
        return NextResponse.json(
          { error: "This coupon is for new users only." },
          { status: 400 }
        );
      }
    }

    const base = calculateOrderPrice(Number(quantity), service.pricePer1000);
    if (base.subtotal < coupon.minOrderAmount) {
      return NextResponse.json(
        {
          error: `Minimum order of ${formatInr(coupon.minOrderAmount)} required.`,
        },
        { status: 400 }
      );
    }

    const pricing = calculateOrderPrice(
      Number(quantity),
      service.pricePer1000,
      coupon.discountType,
      coupon.discountValue,
      coupon.maxDiscountAmount
    );

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      description: coupon.description,
      ...pricing,
    });
  } catch (err) {
    console.error("[API:Coupons:Validate]", err);
    return NextResponse.json(
      { error: "Unable to validate coupon." },
      { status: 500 }
    );
  }
}
