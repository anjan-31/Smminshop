import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { retryPendingProviderOrders } from "@/lib/orders";
import { syncOrderWithProvider } from "@/lib/providerClient";
import { Order } from "@/models";

export async function POST(_req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const userId = auth.ctx.user._id;

  // Retry any of this user's Pending orders waiting for provider balance
  const autoRetry = await retryPendingProviderOrders({
    userId,
    limit: 20,
  }).catch(() => ({ checked: 0, dispatched: 0, stillWaiting: 0, failed: 0 }));

  const orders = await Order.find({
    userId,
    providerOrderId: { $nin: ["", null] },
    status: { $in: ["Pending", "Processing", "In Progress"] },
  });

  const results: Array<{ id: string; orderNumber: number; status: string; ok: boolean }> = [];
  for (const order of orders) {
    try {
      const updated = await syncOrderWithProvider(order);
      results.push({
        id: String(order._id),
        orderNumber: order.orderNumber,
        status: updated.status,
        ok: true,
      });
    } catch {
      results.push({
        id: String(order._id),
        orderNumber: order.orderNumber,
        status: order.status,
        ok: false,
      });
    }
  }

  return NextResponse.json({ ok: true, autoRetry, results });
}
