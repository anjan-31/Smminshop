import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { OrderError, placeMultipleSmmOrders } from "@/lib/orders";
import { escapeRegex } from "@/lib/utils";
import { createOrderSchema, extractOrderLinks } from "@/lib/validation";
import { Order, ORDER_STATUSES } from "@/models";

export async function GET(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;
  const search = req.nextUrl.searchParams.get("q")?.trim() || "";
  const status = req.nextUrl.searchParams.get("status")?.trim() || "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("limit") || 20)));

  const query: Record<string, unknown> = { userId: user._id };

  if (status && ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) {
    query.status = status;
  }

  if (search) {
    const cleanNum = Number(search.replace(/^#|^SMM-/i, ""));
    const rx = new RegExp(escapeRegex(search), "i");
    query.$or = [
      { orderCode: rx },
      { serviceName: rx },
      { link: rx },
      ...(Number.isInteger(cleanNum) && cleanNum > 0 ? [{ orderNumber: cleanNum }] : []),
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(query),
  ]);

  return NextResponse.json({
    orders,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order details" },
        { status: 400 }
      );
    }

    const targetLinks = extractOrderLinks(parsed.data);
    const result = await placeMultipleSmmOrders({
      userId: auth.ctx.user._id,
      serviceIdentifier: parsed.data.serviceId,
      links: targetLinks,
      quantity: parsed.data.quantity,
      comments: parsed.data.comments,
      couponCode: parsed.data.couponCode,
      source: "web",
    });

    const message =
      result.count > 1
        ? `${result.count} orders (#${result.orders[0].orderNumber}–#${
            result.orders[result.orders.length - 1].orderNumber
          }) created successfully!`
        : `Order #${result.order.orderNumber} created successfully!`;

    return NextResponse.json(
      {
        order: result.order,
        orders: result.orders,
        count: result.count,
        totalCharged: result.totalCharged,
        balanceAfter: result.balanceAfter,
        message,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[API:Orders:POST]", err);
    return NextResponse.json(
      { error: "Unable to place order right now." },
      { status: 500 }
    );
  }
}
