import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { retryPendingProviderOrders } from "@/lib/orders";
import { syncOrderWithProvider } from "@/lib/providerClient";
import { Order } from "@/models";

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const autoRetry = await retryPendingProviderOrders({ limit: 50 }).catch(
    () => ({ checked: 0, dispatched: 0, stillWaiting: 0, failed: 0 })
  );

  const activeOrders = await Order.find({
    providerId: { $ne: null },
    providerOrderId: { $nin: ["", null] },
    status: { $in: ["Pending", "Processing", "In Progress"] },
  }).limit(40);

  let synced = 0;
  for (const order of activeOrders) {
    await syncOrderWithProvider(order);
    synced += 1;
  }

  const retryNote =
    autoRetry.dispatched > 0
      ? ` Auto-placed ${autoRetry.dispatched} pending order(s).`
      : autoRetry.stillWaiting > 0
      ? ` ${autoRetry.stillWaiting} order(s) still waiting for provider funds.`
      : "";

  return NextResponse.json({
    synced,
    autoRetry,
    message: `Synced ${synced} active provider order(s).${retryNote}`,
  });
}
