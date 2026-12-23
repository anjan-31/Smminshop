import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { escapeRegex } from "@/lib/utils";
import { Order, ORDER_STATUSES } from "@/models";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const status = req.nextUrl.searchParams.get("status")?.trim() || "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const limit = 25;

  const query: Record<string, unknown> = {};
  if (status && ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) {
    query.status = status;
  }
  if (q) {
    const num = Number(q.replace(/^#|^SMM-/i, ""));
    const rx = new RegExp(escapeRegex(q), "i");
    query.$or = [
      { orderCode: rx },
      { serviceName: rx },
      { link: rx },
      { providerOrderId: rx },
      ...(Number.isInteger(num) && num > 0 ? [{ orderNumber: num }] : []),
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate("userId", "name email")
      .populate("providerId", "name")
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
