import { NextRequest, NextResponse } from "next/server";
import { processDueAutoOrders } from "@/lib/autoOrders";
import { safeEqual } from "@/lib/crypto";
import { connectDB } from "@/lib/db";
import { retryPendingProviderOrders } from "@/lib/orders";
import { syncOrderWithProvider } from "@/lib/providerClient";
import { syncDueProvidersIfNeeded } from "@/lib/providerServiceSync";
import { Order } from "@/models";

async function handleSync(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token || !safeEqual(token, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  // Run any due prepaid scheduled Auto Orders
  const autoOrders = await processDueAutoOrders({ limit: 100 }).catch(() => ({
    checked: 0,
    executed: 0,
    completed: 0,
    errors: 0,
  }));

  // First, auto-dispatch any Pending orders waiting for provider API funds
  const autoRetry = await retryPendingProviderOrders({ limit: 100 }).catch(
    () => ({ checked: 0, dispatched: 0, stillWaiting: 0, failed: 0 })
  );

  const activeOrders = await Order.find({
    providerId: { $ne: null },
    providerOrderId: { $nin: ["", null] },
    status: { $in: ["Pending", "Processing", "In Progress"] },
  }).limit(500);

  let synced = 0;
  for (const order of activeOrders) {
    await syncOrderWithProvider(order);
    synced += 1;
  }

  const syncedServices = await syncDueProvidersIfNeeded().catch(() => []);

  return NextResponse.json({ ok: true, autoOrders, autoRetry, synced, syncedServices });
}

export async function GET(req: NextRequest) {
  return handleSync(req);
}

export async function POST(req: NextRequest) {
  return handleSync(req);
}
