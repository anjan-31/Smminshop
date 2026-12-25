import { Types } from "mongoose";
import { AutoOrder, Order, Provider, Service } from "@/models";
import { isInsufficientFundsError, submitProviderOrder } from "./providerClient";
import { getNextOrderNumber } from "./settings";
import { calculateOrderPrice, formatInr, roundInr } from "./utils";
import { createNotification } from "./wallet";

export const MAX_AUTO_ORDER_RUNS = 720;

export function calculateAutoOrderPlan(params: {
  pricePer1000: number;
  quantityPerRun: number;
  intervalMinutes: number;
  startAt: Date;
  endAt: Date;
}) {
  const intervalMs = Math.max(15, Math.floor(params.intervalMinutes)) * 60 * 1000;
  const startMs = params.startAt.getTime();
  const endMs = params.endAt.getTime();

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return {
      valid: false as const,
      error: "End time must be after or equal to Start time.",
      totalRuns: 0,
      pricePerRun: 0,
      totalPrepaid: 0,
      totalQuantity: 0,
    };
  }

  const totalRuns = Math.floor((endMs - startMs) / intervalMs) + 1;
  if (totalRuns < 1) {
    return {
      valid: false as const,
      error: "Selected time range produces 0 runs.",
      totalRuns: 0,
      pricePerRun: 0,
      totalPrepaid: 0,
      totalQuantity: 0,
    };
  }
  if (totalRuns > MAX_AUTO_ORDER_RUNS) {
    return {
      valid: false as const,
      error: `Maximum ${MAX_AUTO_ORDER_RUNS} scheduled runs allowed per Auto Order.`,
      totalRuns,
      pricePerRun: 0,
      totalPrepaid: 0,
      totalQuantity: 0,
    };
  }

  const singlePricing = calculateOrderPrice(params.quantityPerRun, params.pricePer1000);
  const pricePerRun = roundInr(singlePricing.total, 4);
  const totalPrepaid = roundInr(pricePerRun * totalRuns, 2);
  const totalQuantity = params.quantityPerRun * totalRuns;

  return {
    valid: true as const,
    error: "",
    totalRuns,
    pricePerRun,
    totalPrepaid,
    totalQuantity,
  };
}

/**
 * Executes a single prepaid run for a due AutoOrder.
 * Atomically claims the slot by advancing nextRunAt & runsCompleted first
 * so concurrent cron invocations cannot place duplicate orders.
 */
export async function executeAutoOrderRun(autoOrderId: Types.ObjectId | string) {
  const now = new Date();
  const current = await AutoOrder.findById(autoOrderId);
  if (!current || current.status !== "active") {
    return { executed: false, reason: "not_active" as const };
  }
  if (current.runsCompleted >= current.totalRuns) {
    await AutoOrder.updateOne(
      { _id: current._id, status: "active" },
      { $set: { status: "completed" } }
    );
    return { executed: false, reason: "completed" as const };
  }

  const intervalMs = current.intervalMinutes * 60 * 1000;
  const nextRunIndex = current.runsCompleted + 1;
  const nextScheduledAt = new Date(current.startAt.getTime() + nextRunIndex * intervalMs);
  const willComplete =
    nextRunIndex >= current.totalRuns || nextScheduledAt.getTime() > current.endAt.getTime();

  // Atomic slot claim
  const claimed = await AutoOrder.findOneAndUpdate(
    {
      _id: current._id,
      status: "active",
      runsCompleted: current.runsCompleted,
      nextRunAt: { $lte: now },
    },
    {
      $set: {
        runsCompleted: nextRunIndex,
        lastRunAt: now,
        nextRunAt: nextScheduledAt,
        status: willComplete ? "completed" : "active",
      },
    },
    { new: true }
  );

  if (!claimed) {
    return { executed: false, reason: "already_claimed" as const };
  }

  try {
    const service = await Service.findById(claimed.serviceId);
    if (!service) {
      throw new Error("Referenced service no longer exists.");
    }

    const orderNumber = await getNextOrderNumber();
    const orderCode = `SMM-${orderNumber}`;
    const order = await Order.create({
      orderNumber,
      orderCode,
      userId: claimed.userId,
      serviceId: service._id,
      publicServiceId: service.serviceId,
      serviceName: service.name,
      platform: service.platform,
      link: claimed.link,
      quantity: claimed.quantityPerRun,
      unitPricePer1000: service.pricePer1000,
      subtotal: claimed.pricePerRun,
      discountAmount: 0,
      totalPrice: claimed.pricePerRun,
      status: "Pending",
      providerId: service.providerId || null,
      source: "web",
      refillAvailable: service.refillAvailable,
      statusHistory: [
        {
          status: "Pending",
          note: `Auto Order run ${nextRunIndex}/${claimed.totalRuns} (prepaid)`,
          timestamp: now,
        },
      ],
    });

    // Dispatch to external provider if configured
    if (service.providerId && service.providerServiceId) {
      const provider = await Provider.findById(service.providerId);
      if (provider && provider.isActive) {
        try {
          const providerOrderId = await submitProviderOrder({
            provider,
            providerServiceId: service.providerServiceId,
            link: claimed.link,
            quantity: claimed.quantityPerRun,
          });
          if (providerOrderId) {
            order.providerOrderId = providerOrderId;
            order.status = "Processing";
            order.statusHistory.push({
              status: "Processing",
              note: `Dispatched to provider (ID: ${providerOrderId})`,
              timestamp: new Date(),
            });
            await order.save();
          }
        } catch (dispatchErr) {
          const errMsg =
            dispatchErr instanceof Error
              ? dispatchErr.message
              : "Provider dispatch failed";
          order.providerSyncError = errMsg;
          if (isInsufficientFundsError(errMsg)) {
            order.awaitingProviderFunds = true;
          }
          await order.save();
        }
      }
    }

    await AutoOrder.updateOne(
      { _id: claimed._id },
      {
        $push: { orderNumbers: orderNumber },
        $set: { lastError: "" },
      }
    );

    if (willComplete) {
      await createNotification({
        userId: claimed.userId,
        type: "order",
        title: "Auto Order Completed",
        message: `All ${claimed.totalRuns} scheduled runs for ${claimed.serviceName} have been placed (${formatInr(claimed.totalPrepaid)} prepaid).`,
        link: "/dashboard/orders",
      });
    }

    return { executed: true, orderNumber, completed: willComplete };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Auto order run failed";
    await AutoOrder.updateOne(
      { _id: claimed._id },
      { $set: { lastError: msg } }
    );
    return { executed: false, reason: "error" as const, error: msg };
  }
}

/**
 * Finds and runs all active AutoOrders whose nextRunAt has passed.
 * If multiple runs were missed while idle, processes one run per invocation
 * (or loops up to maxCatchupPerOrder to stay timely).
 */
export async function processDueAutoOrders(options?: { limit?: number }) {
  const limit = Math.min(200, Math.max(1, options?.limit ?? 50));
  const now = new Date();
  const due = await AutoOrder.find({
    status: "active",
    nextRunAt: { $lte: now },
  })
    .sort({ nextRunAt: 1 })
    .limit(limit)
    .select("_id")
    .lean();

  let executed = 0;
  let completed = 0;
  let errors = 0;

  for (const row of due) {
    const res = await executeAutoOrderRun(row._id);
    if (res.executed) {
      executed += 1;
      if (res.completed) completed += 1;
    } else if (res.reason === "error") {
      errors += 1;
    }
  }

  return { checked: due.length, executed, completed, errors };
}
