import { NextRequest, NextResponse } from "next/server";
import { sha256 } from "@/lib/crypto";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { OrderError, placeSmmOrder, requestOrderCancel, requestOrderRefill } from "@/lib/orders";
import { checkRateLimit } from "@/lib/rateLimit";
import { getGlobalSettings } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { normalizeCustomComments } from "@/lib/validation";
import { scheduleDueProviderSyncInBackground } from "@/lib/providerServiceSync";
import { ApiKey, Order, Service, User, Wallet } from "@/models";

async function parseBodyParams(req: NextRequest): Promise<Record<string, string>> {
  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const json = await req.json();
    const out: Record<string, string> = {};
    if (json && typeof json === "object") {
      for (const [k, v] of Object.entries(json)) {
        if (v !== undefined && v !== null) out[k] = String(v);
      }
    }
    return out;
  }

  const raw = await req.text();
  const params = new URLSearchParams(raw);
  const out: Record<string, string> = {};
  for (const [k, v] of params.entries()) {
    out[k] = v;
  }
  return out;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  try {
    const params = await parseBodyParams(req);
    const apiKeyRaw = params.key?.trim();
    const action = params.action?.trim().toLowerCase();

    if (!apiKeyRaw) {
      return NextResponse.json({ error: "API key is required" }, { status: 401 });
    }
    if (!action) {
      return NextResponse.json({ error: "Action parameter is required" }, { status: 400 });
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Database is not configured on the server." },
        { status: 503 }
      );
    }

    await connectDB();
    const settings = await getGlobalSettings();

    if (!settings.resellerApiEnabled) {
      return NextResponse.json(
        { error: "Reseller API is temporarily disabled." },
        { status: 503 }
      );
    }

    const keyRecord = await ApiKey.findOne({
      keyHash: sha256(apiKeyRaw),
      isActive: true,
    });
    if (!keyRecord) {
      return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
    }

    const user = await User.findById(keyRecord.userId);
    if (!user || user.isBlocked) {
      return NextResponse.json(
        { error: "Account unavailable or suspended" },
        { status: 403 }
      );
    }

    const limitPerMin =
      keyRecord.rateLimitPerMinute || settings.defaultApiRateLimitPerMin || 60;
    const rate = checkRateLimit(`v2:${keyRecord._id.toString()}`, limitPerMin, 60_000);

    const recordUsage = async (statusCode: number, details: string) => {
      await ApiKey.findByIdAndUpdate(keyRecord._id, {
        $inc: { totalRequests: 1 },
        $set: { lastUsedAt: new Date() },
        $push: {
          usageLogs: {
            $each: [
              {
                action,
                statusCode,
                ipAddress: ip,
                details: details.slice(0, 120),
                createdAt: new Date(),
              },
            ],
            $slice: -50,
          },
        },
      }).catch(() => undefined);
    };

    if (!rate.allowed) {
      await recordUsage(429, "Rate limit exceeded");
      return NextResponse.json(
        { error: "Rate limit exceeded. Try again shortly." },
        { status: 429 }
      );
    }

    if (action === "balance") {
      const wallet = await Wallet.findOne({ userId: user._id });
      await recordUsage(200, "Checked balance");
      return NextResponse.json({
        balance: String(wallet?.balance ?? 0),
        currency: "INR",
      });
    }

    if (action === "services") {
      scheduleDueProviderSyncInBackground();
      const services = await Service.find({ status: "active" })
        .populate("categoryId", "name")
        .sort({ sortOrder: 1, serviceId: 1 })
        .lean();

      await recordUsage(200, `Listed ${services.length} services`);
      return NextResponse.json(
        services.map((s) => ({
          service: s.serviceId,
          name: s.name,
          type: s.type,
          category:
            (s.categoryId as unknown as { name?: string })?.name || s.platform,
          rate: String(s.pricePer1000),
          min: String(s.minQuantity),
          max: String(s.maxQuantity),
          refill: s.refillAvailable,
          cancel: s.cancelAvailable,
        }))
      );
    }

    if (action === "add") {
      const service = params.service;
      const link = params.link;
      const comments = params.comments;
      const commentCount = comments ? normalizeCustomComments(comments).length : 0;
      const quantity = params.quantity ? Number(params.quantity) : commentCount;

      if (!service || !link || !Number.isFinite(quantity) || quantity <= 0) {
        await recordUsage(400, "Missing service, link, or quantity");
        return NextResponse.json(
          { error: "Parameters service, link, and quantity (or comments) are required." },
          { status: 400 }
        );
      }

      try {
        const res = await placeSmmOrder({
          userId: user._id,
          serviceIdentifier: service,
          link,
          quantity,
          comments,
          source: "api",
        });
        await recordUsage(200, `Placed order #${res.order.orderNumber}`);
        return NextResponse.json({ order: res.order.orderNumber });
      } catch (err) {
        const status = err instanceof OrderError ? err.status : 400;
        const msg = err instanceof Error ? err.message : "Order failed";
        await recordUsage(status, msg);
        return NextResponse.json({ error: msg }, { status });
      }
    }

    if (action === "status") {
      if (params.orders) {
        const ids = params.orders
          .split(",")
          .map((x) => Number(x.trim()))
          .filter((n) => Number.isInteger(n) && n > 0)
          .slice(0, 100);

        const orders = await Order.find({
          userId: user._id,
          orderNumber: { $in: ids },
        }).lean();

        const map: Record<string, unknown> = {};
        for (const id of ids) {
          const found = orders.find((o) => o.orderNumber === id);
          map[String(id)] = found
            ? {
                charge: String(found.totalPrice),
                start_count: String(found.startCount),
                status: found.status,
                remains: String(found.remains),
                currency: "INR",
              }
            : { error: "Incorrect order ID" };
        }
        await recordUsage(200, `Multi-status (${ids.length} orders)`);
        return NextResponse.json(map);
      }

      const orderNum = Number(params.order);
      if (!Number.isInteger(orderNum) || orderNum <= 0) {
        await recordUsage(400, "Invalid order ID");
        return NextResponse.json({ error: "Incorrect order ID" }, { status: 400 });
      }

      const order = await Order.findOne({
        userId: user._id,
        orderNumber: orderNum,
      }).lean();

      if (!order) {
        await recordUsage(404, `Order #${orderNum} not found`);
        return NextResponse.json({ error: "Incorrect order ID" }, { status: 404 });
      }

      await recordUsage(200, `Status #${orderNum}`);
      return NextResponse.json({
        charge: String(order.totalPrice),
        start_count: String(order.startCount),
        status: order.status,
        remains: String(order.remains),
        currency: "INR",
      });
    }

    if (action === "refill") {
      const orderNum = Number(params.order);
      const order = await Order.findOne({ userId: user._id, orderNumber: orderNum });
      if (!order) {
        await recordUsage(404, "Order not found for refill");
        return NextResponse.json({ error: "Incorrect order ID" }, { status: 404 });
      }
      try {
        const updated = await requestOrderRefill(order._id.toString(), user._id);
        await recordUsage(200, `Refill #${orderNum}`);
        return NextResponse.json({ refill: updated.providerRefillId || updated.orderNumber });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Refill error";
        await recordUsage(400, msg);
        return NextResponse.json({ error: msg }, { status: 400 });
      }
    }

    if (action === "refill_status") {
      const orderNum = Number(params.refill || params.order);
      const order = await Order.findOne({
        userId: user._id,
        $or: [{ orderNumber: Number.isFinite(orderNum) ? orderNum : -1 }, { providerRefillId: String(params.refill || "") }],
      }).lean();
      if (!order) {
        return NextResponse.json({ error: "Refill record not found" }, { status: 404 });
      }
      await recordUsage(200, `Refill status #${order.orderNumber}`);
      return NextResponse.json({ status: order.refillStatus });
    }

    if (action === "cancel") {
      const rawOrders = (params.orders || params.order || "")
        .split(",")
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isInteger(n) && n > 0)
        .slice(0, 50);

      const results = [];
      for (const ordNum of rawOrders) {
        const ord = await Order.findOne({ userId: user._id, orderNumber: ordNum });
        if (!ord) {
          results.push({ order: ordNum, cancel: { error: "Incorrect order ID" } });
          continue;
        }
        try {
          await requestOrderCancel(ord._id.toString(), user._id);
          results.push({ order: ordNum, cancel: 1 });
        } catch (err) {
          results.push({
            order: ordNum,
            cancel: { error: err instanceof Error ? err.message : "Cannot cancel" },
          });
        }
      }
      await recordUsage(200, `Cancel (${rawOrders.length})`);
      return NextResponse.json(results);
    }

    await recordUsage(400, `Unknown action: ${action}`);
    return NextResponse.json({ error: "Incorrect action" }, { status: 400 });
  } catch (err) {
    console.error("[API:v2]", err);
    return NextResponse.json({ error: "Internal API error" }, { status: 500 });
  }
}
