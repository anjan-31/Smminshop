import { Types } from "mongoose";
import { IOrder, IProvider, IService, Coupon, Order, Provider, Service, User, Wallet } from "@/models";
import { withOptionalTransaction } from "./db";
import {
  fetchProviderBalance,
  isInsufficientFundsError,
  submitProviderCancel,
  submitProviderOrder,
  submitProviderRefill,
} from "./providerClient";
import { getNextOrderNumber } from "./settings";
import { calculateOrderPrice, formatInr, roundInr, sanitizeLink } from "./utils";
import { normalizeCustomComments } from "./validation";
import {
  checkAndNotifyLowBalance,
  createNotification,
  debitWalletAtomic,
} from "./wallet";

export class OrderError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

async function resolveOrderServiceAndPricing(params: {
  userId: Types.ObjectId;
  serviceIdentifier: string | number;
  quantity: number;
  comments?: string | string[];
  couponCode?: string;
  orderCount?: number;
}) {
  const orderCount = Math.max(1, params.orderCount ?? 1);

  // Lookup service either by ObjectId or public numeric serviceId
  const service =
    typeof params.serviceIdentifier === "number" ||
    /^\d+$/.test(String(params.serviceIdentifier))
      ? await Service.findOne({ serviceId: Number(params.serviceIdentifier) })
      : await Service.findById(String(params.serviceIdentifier));

  if (!service) {
    throw new OrderError("Selected service was not found.", 404);
  }
  if (service.status !== "active") {
    throw new OrderError(
      `Service "${service.name}" is currently ${service.status} and cannot accept orders.`,
      400
    );
  }

  const commentLines = normalizeCustomComments(params.comments);
  const normalizedComments = commentLines.join("\n");

  if (service.type === "custom_comments" && commentLines.length === 0) {
    throw new OrderError(
      "Please enter custom comments (at least 1 line) before placing this order.",
      400
    );
  }

  const quantity =
    service.type === "custom_comments"
      ? commentLines.length
      : Math.floor(Number(params.quantity));
  if (!Number.isFinite(quantity) || quantity < service.minQuantity) {
    throw new OrderError(
      service.type === "custom_comments"
        ? `Minimum ${service.minQuantity} comments required for this service.`
        : `Minimum quantity for this service is ${service.minQuantity}.`,
      400
    );
  }
  if (quantity > service.maxQuantity) {
    throw new OrderError(
      service.type === "custom_comments"
        ? `Maximum ${service.maxQuantity} comments allowed for this service.`
        : `Maximum quantity for this service is ${service.maxQuantity}.`,
      400
    );
  }

  // Optional Coupon Validation (before computing final charge)
  let appliedCouponId: Types.ObjectId | null = null;
  let appliedCouponCode = "";
  let discountType: "percentage" | "fixed" | undefined;
  let discountValue = 0;
  let maxDiscountAmount = 0;

  const basePricing = calculateOrderPrice(quantity, service.pricePer1000);
  if (params.couponCode && params.couponCode.trim()) {
    const code = params.couponCode.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code, isActive: true });
    if (!coupon) {
      throw new OrderError("Invalid or inactive coupon code.", 400);
    }
    // Force old users to be eligible too: existing DB records may still have
    // newUsersOnly = true from before. Fix it on every WELCOME10 usage.
    if (code === "WELCOME10" && coupon.newUsersOnly === true) {
      await Coupon.updateOne({ _id: coupon._id }, { $set: { newUsersOnly: false } });
      coupon.newUsersOnly = false;
    }
    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      throw new OrderError("This coupon code has expired.", 400);
    }
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
      throw new OrderError("This coupon has reached its maximum usage limit.", 400);
    }
    if (coupon.maxUses > 0 && coupon.usedCount + orderCount > coupon.maxUses) {
      throw new OrderError(
        `Coupon ${code} has only ${Math.max(0, coupon.maxUses - coupon.usedCount)} remaining global use(s).`,
        400
      );
    }
    if (basePricing.subtotal < coupon.minOrderAmount) {
      throw new OrderError(
        `Minimum order of ${formatInr(coupon.minOrderAmount)} required for coupon ${code}.`,
        400
      );
    }
    const userUsage = coupon.usedBy.find(
      (u) => u.userId.toString() === params.userId.toString()
    );
    const usedByUser = userUsage?.count ?? 0;
    if (usedByUser >= coupon.perUserLimit) {
      throw new OrderError(
        "You have already reached the usage limit for this coupon.",
        400
      );
    }
    if (usedByUser + orderCount > coupon.perUserLimit) {
      const remaining = Math.max(0, coupon.perUserLimit - usedByUser);
      throw new OrderError(
        `Coupon ${code} allows ${remaining} more use(s) on your account, which cannot cover ${orderCount} links.`,
        400
      );
    }

    if (coupon.newUsersOnly) {
      const priorOrders = await Order.countDocuments({ userId: params.userId });
      if (priorOrders > 0) {
        throw new OrderError("This coupon is for new users only.", 400);
      }
    }

    appliedCouponId = coupon._id;
    appliedCouponCode = coupon.code;
    discountType = coupon.discountType;
    discountValue = coupon.discountValue;
    maxDiscountAmount = coupon.maxDiscountAmount;
  }

  const pricing = calculateOrderPrice(
    quantity,
    service.pricePer1000,
    discountType,
    discountValue,
    maxDiscountAmount
  );

  // Enforce a tiny positive charge or exact computed amount
  const finalCharge = Math.max(0.01, pricing.total);

  return {
    service,
    quantity,
    normalizedComments,
    pricing,
    finalCharge,
    appliedCouponId,
    appliedCouponCode,
  };
}

export interface DispatchOrderResult {
  dispatched: boolean;
  awaitingFunds: boolean;
  error?: string;
  providerOrderId?: string;
}

/**
 * Safely dispatches a single or combo order to its mapped external provider.
 * - For combo services, tracks each sub-order in `order.providerSubOrders` so
 *   retrying after a partial failure (e.g. insufficient provider balance) NEVER
 *   duplicates already-placed legs.
 * - If the provider API reports insufficient balance/funds, keeps the order in
 *   `Pending` with `awaitingProviderFunds = true` so it will auto-dispatch as
 *   soon as balance is topped up.
 */
export async function dispatchOrderToProvider(
  order: IOrder,
  options?: {
    service?: IService | null;
    provider?: IProvider | null;
    isRetry?: boolean;
    isAdminManual?: boolean;
  }
): Promise<DispatchOrderResult> {
  const service =
    options?.service !== undefined
      ? options.service
      : await Service.findById(order.serviceId);

  if (
    !service ||
    !service.providerId ||
    (!service.providerServiceId &&
      (!service.comboItems || service.comboItems.length === 0))
  ) {
    return {
      dispatched: false,
      awaitingFunds: false,
      error: "This service is not mapped to an external provider.",
    };
  }

  const provider =
    options?.provider !== undefined
      ? options.provider
      : await Provider.findById(service.providerId);

  if (!provider || !provider.isActive) {
    return {
      dispatched: false,
      awaitingFunds: false,
      error: "Mapped provider is inactive or missing.",
    };
  }

  // Ensure order points to the resolved provider
  if (!order.providerId || order.providerId.toString() !== provider._id.toString()) {
    order.providerId = provider._id;
  }

  if (options?.isRetry) {
    order.providerRetryCount = (order.providerRetryCount || 0) + 1;
    order.lastProviderRetryAt = new Date();
  }

  const isCombo = Boolean(service.comboItems && service.comboItems.length > 0);
  const actionLabel = options?.isAdminManual
    ? "Manually forwarded"
    : options?.isRetry
    ? "Auto-dispatched"
    : "Dispatched";

  try {
    if (isCombo) {
      const items = service.comboItems!;
      const existingSubs = Array.isArray(order.providerSubOrders)
        ? order.providerSubOrders
        : [];

      // Initialize or sync sub-order tracking list
      const subOrders = items.map((item, idx) => {
        const existing = existingSubs[idx];
        const qty = item.quantity * order.quantity;
        if (
          existing &&
          existing.providerServiceId === item.providerServiceId &&
          existing.providerOrderId
        ) {
          return {
            providerServiceId: item.providerServiceId,
            quantity: qty,
            label: item.label || "",
            providerOrderId: existing.providerOrderId,
            error: "",
          };
        }
        return {
          providerServiceId: item.providerServiceId,
          quantity: qty,
          label: item.label || "",
          providerOrderId: existing?.providerOrderId || "",
          error: existing?.error || "",
        };
      });

      order.providerSubOrders = subOrders;

      let completedCount = 0;
      let lastErrMsg = "";
      let hitLowFunds = false;
      const legProviderCache = new Map<string, IProvider | null>();
      legProviderCache.set(provider._id.toString(), provider);

      for (let i = 0; i < subOrders.length; i++) {
        const sub = subOrders[i];
        const legDef = items[i];
        if (sub.providerOrderId) {
          completedCount += 1;
          continue;
        }
        try {
          const targetProviderId = legDef?.providerId?.toString();
          let legProvider: IProvider | null = provider;
          if (targetProviderId && targetProviderId !== provider._id.toString()) {
            if (!legProviderCache.has(targetProviderId)) {
              legProviderCache.set(
                targetProviderId,
                await Provider.findById(targetProviderId)
              );
            }
            legProvider = legProviderCache.get(targetProviderId) ?? null;
          }
          if (!legProvider || !legProvider.isActive) {
            throw new Error(
              `Mapped provider for combo leg "${sub.label || sub.providerServiceId}" is inactive or missing.`
            );
          }

          const pid = await submitProviderOrder({
            provider: legProvider,
            providerServiceId: sub.providerServiceId,
            link: order.link,
            quantity: sub.quantity,
          });
          sub.providerOrderId = pid;
          sub.error = "";
          completedCount += 1;
          order.markModified("providerSubOrders");
          await order.save();
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Provider submission failed";
          sub.error = msg;
          lastErrMsg = msg;
          if (isInsufficientFundsError(msg)) {
            hitLowFunds = true;
          }
          order.markModified("providerSubOrders");
          // Stop dispatching remaining combo legs if provider has insufficient funds
          if (hitLowFunds) break;
        }
      }

      if (completedCount === subOrders.length) {
        const summary = subOrders
          .map((s) => `${s.label || s.providerServiceId}:#${s.providerOrderId}`)
          .join(", ");
        order.providerOrderId = subOrders[0]?.providerOrderId || "";
        order.providerSyncError = "";
        order.awaitingProviderFunds = false;
        order.status = "Processing";
        order.statusHistory.push({
          status: "Processing",
          note: `${actionLabel} combo to ${provider.name}: ${summary}`,
          timestamp: new Date(),
        });
        await order.save();

        if (options?.isRetry) {
          await createNotification({
            userId: order.userId as Types.ObjectId,
            type: "order",
            title: `Order #${order.orderNumber} Started`,
            message: `Your combo order for ${order.serviceName} is now processing.`,
            link: "/dashboard/orders",
          });
        }

        return {
          dispatched: true,
          awaitingFunds: false,
          providerOrderId: order.providerOrderId,
        };
      }

      const pendingNote = hitLowFunds
        ? `Waiting for provider API balance (${completedCount}/${subOrders.length} legs placed): ${lastErrMsg}`
        : `Combo partially pending (${completedCount}/${subOrders.length} legs placed): ${lastErrMsg}`;

      const wasAlreadyWaiting = Boolean(order.awaitingProviderFunds);
      order.providerSyncError = pendingNote;
      order.awaitingProviderFunds = hitLowFunds;
      order.status = "Pending";
      if (hitLowFunds && !wasAlreadyWaiting) {
        order.statusHistory.push({
          status: "Pending",
          note: "Queued pending provider API balance top-up; will auto-dispatch automatically.",
          timestamp: new Date(),
        });
      }
      await order.save();

      return {
        dispatched: false,
        awaitingFunds: hitLowFunds,
        error: pendingNote,
      };
    }

    // Standard single-service order dispatch
    const providerOrderId = await submitProviderOrder({
      provider,
      providerServiceId: service.providerServiceId!,
      link: order.link,
      quantity: order.quantity,
      comments:
        service.type === "custom_comments" ? order.comments || undefined : undefined,
    });

    order.providerOrderId = providerOrderId;
    order.providerSyncError = "";
    order.awaitingProviderFunds = false;
    order.status = "Processing";
    order.statusHistory.push({
      status: "Processing",
      note: `${actionLabel} to provider ${provider.name} (#${providerOrderId})`,
      timestamp: new Date(),
    });
    await order.save();

    if (options?.isRetry) {
      await createNotification({
        userId: order.userId as Types.ObjectId,
        type: "order",
        title: `Order #${order.orderNumber} Started`,
        message: `Your order for ${order.serviceName} is now processing.`,
        link: "/dashboard/orders",
      });
    }

    return {
      dispatched: true,
      awaitingFunds: false,
      providerOrderId,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Provider submission failed";
    const lowFunds = isInsufficientFundsError(msg);
    const wasAlreadyWaiting = Boolean(order.awaitingProviderFunds);

    order.providerSyncError = lowFunds
      ? `Waiting for provider API balance: ${msg}`
      : msg;
    order.awaitingProviderFunds = lowFunds;
    order.status = "Pending";
    if (lowFunds && !wasAlreadyWaiting) {
      order.statusHistory.push({
        status: "Pending",
        note: "Queued pending provider API balance top-up; will auto-dispatch automatically.",
        timestamp: new Date(),
      });
    }
    await order.save();

    return {
      dispatched: false,
      awaitingFunds: lowFunds,
      error: msg,
    };
  }
}

/**
 * Automatically retries Pending orders that are queued without a provider order ID
 * (e.g. waiting for provider API balance to be added), FIFO oldest-first.
 */
export async function retryPendingProviderOrders(options?: {
  providerId?: string | Types.ObjectId;
  userId?: string | Types.ObjectId;
  limit?: number;
}): Promise<{
  checked: number;
  dispatched: number;
  stillWaiting: number;
  failed: number;
}> {
  const filter: Record<string, unknown> = {
    status: "Pending",
    providerId: { $ne: null },
    $or: [
      { providerOrderId: { $in: ["", null] } },
      { awaitingProviderFunds: true },
    ],
  };

  if (options?.providerId) {
    filter.providerId = options.providerId;
  }
  if (options?.userId) {
    filter.userId = options.userId;
  }

  const pendingOrders = await Order.find(filter)
    .sort({ createdAt: 1 })
    .limit(options?.limit ?? 50);

  if (pendingOrders.length === 0) {
    return { checked: 0, dispatched: 0, stillWaiting: 0, failed: 0 };
  }

  // Group provider balances so we check each provider once per sweep
  const providerCache = new Map<string, IProvider | null>();
  const providerBlockedLowBalance = new Set<string>();
  const providerBalanceChecked = new Set<string>();

  let dispatched = 0;
  let stillWaiting = 0;
  let failed = 0;

  for (const order of pendingOrders) {
    const pid = order.providerId?.toString();
    if (!pid) continue;

    if (providerBlockedLowBalance.has(pid)) {
      stillWaiting += 1;
      continue;
    }

    let provider: IProvider | null = providerCache.get(pid) ?? null;
    if (!providerCache.has(pid)) {
      provider = await Provider.findById(pid);
      providerCache.set(pid, provider);
    }

    if (!provider || !provider.isActive) {
      continue;
    }

    if (!providerBalanceChecked.has(pid)) {
      providerBalanceChecked.add(pid);
      try {
        const { balance } = await fetchProviderBalance(provider);
        provider.balance = balance;
        if (balance <= 0) {
          providerBlockedLowBalance.add(pid);
          stillWaiting += 1;
          continue;
        }
      } catch {
        // Proceed even if balance endpoint temporarily fails; order API will decide
      }
    }

    const result = await dispatchOrderToProvider(order, {
      provider,
      isRetry: true,
    });

    if (result.dispatched) {
      dispatched += 1;
    } else if (result.awaitingFunds) {
      stillWaiting += 1;
      // Stop hammering this provider for the rest of this sweep
      providerBlockedLowBalance.add(pid);
    } else {
      failed += 1;
    }
  }

  return {
    checked: pendingOrders.length,
    dispatched,
    stillWaiting,
    failed,
  };
}

export async function placeSmmOrder(params: {
  userId: Types.ObjectId;
  serviceIdentifier: string | number;
  link: string;
  quantity: number;
  comments?: string | string[];
  couponCode?: string;
  source: "web" | "api";
}) {
  const cleanLink = sanitizeLink(params.link);
  if (cleanLink.length < 3) {
    throw new OrderError("Please provide a valid social media link or handle.");
  }

  const {
    service,
    quantity,
    normalizedComments,
    pricing,
    finalCharge,
    appliedCouponId,
    appliedCouponCode,
  } = await resolveOrderServiceAndPricing({
    userId: params.userId,
    serviceIdentifier: params.serviceIdentifier,
    quantity: params.quantity,
    comments: params.comments,
    couponCode: params.couponCode,
    orderCount: 1,
  });

  // Atomic wallet debit + order creation
  const created = await withOptionalTransaction(async (session) => {
    const orderNumber = await getNextOrderNumber(session);
    const orderCode = `SMM-${orderNumber}`;

    const [order] = await Order.create(
      [
        {
          orderNumber,
          orderCode,
          userId: params.userId,
          serviceId: service._id,
          publicServiceId: service.serviceId,
          serviceName: service.name,
          platform: service.platform,
          link: cleanLink,
          comments: normalizedComments,
          quantity,
          unitPricePer1000: service.pricePer1000,
          subtotal: pricing.subtotal,
          discountAmount: pricing.discount,
          totalPrice: finalCharge,
          couponCode: appliedCouponCode,
          status: "Pending",
          startCount: 0,
          remains: quantity,
          providerId: service.providerId ?? null,
          refillAvailable: service.refillAvailable,
          cancelAvailable: service.cancelAvailable,
          source: params.source,
          statusHistory: [
            {
              status: "Pending",
              note:
                params.source === "api"
                  ? "Order placed via Reseller API"
                  : "Order placed from dashboard",
              timestamp: new Date(),
            },
          ],
        },
      ],
      { session: session ?? undefined }
    );

    // Admin accounts have unlimited free ordering (no wallet balance check or deduction)
    const userDoc = await User.findById(params.userId)
      .select("role")
      .session(session ?? null)
      .lean();
    const isAdminUser = userDoc?.role === "admin";

    let newBalance = 0;
    if (isAdminUser) {
      const existingWallet = await Wallet.findOne({ userId: params.userId })
        .session(session ?? null)
        .lean();
      newBalance = existingWallet?.balance ?? 0;
    } else {
      const debit = await debitWalletAtomic({
        userId: params.userId,
        amount: finalCharge,
        type: "order_debit",
        paymentMethod: "wallet",
        relatedOrderId: order._id,
        description: `Order #${orderNumber} - ${service.name} (Qty: ${quantity})`,
        session,
      });

      if (!debit) {
        throw new OrderError(
          `Insufficient wallet balance. Order total is ${formatInr(finalCharge)}.`,
          402
        );
      }
      newBalance = debit.wallet.balance;
    }

    if (appliedCouponId) {
      const couponDoc = await Coupon.findById(appliedCouponId).session(session ?? null);
      if (couponDoc) {
        couponDoc.usedCount += 1;
        const entry = couponDoc.usedBy.find(
          (u) => u.userId.toString() === params.userId.toString()
        );
        if (entry) {
          entry.count += 1;
        } else {
          couponDoc.usedBy.push({ userId: params.userId, count: 1 });
        }
        await couponDoc.save({ session: session ?? undefined });
      }
    }

    return { order, newBalance };
  });

  // External SMM Provider Dispatch (non-blocking against order creation failure;
  // queues in Pending with awaitingProviderFunds=true if provider API lacks balance)
  await dispatchOrderToProvider(created.order, { service });

  await createNotification({
    userId: params.userId,
    type: "order",
    title: `Order #${created.order.orderNumber} Placed`,
    message: `Your order for ${service.name} (Qty: ${quantity}) has been placed for ${formatInr(
      finalCharge
    )}.`,
    link: "/dashboard/orders",
    sendEmailToo: true,
  });

  await checkAndNotifyLowBalance(params.userId, created.newBalance);

  return {
    order: created.order,
    balanceAfter: created.newBalance,
  };
}

export async function placeMultipleSmmOrders(params: {
  userId: Types.ObjectId;
  serviceIdentifier: string | number;
  links: string[];
  quantity: number;
  comments?: string | string[];
  couponCode?: string;
  source: "web" | "api";
}) {
  const cleanLinks = params.links.map((item) => sanitizeLink(item));
  if (cleanLinks.length === 0 || cleanLinks.some((link) => link.length < 3)) {
    throw new OrderError(
      "Please provide valid social media links or handles (min 3 characters each).",
      400
    );
  }
  if (cleanLinks.length > 25) {
    throw new OrderError("You can place up to 25 links per batch order.", 400);
  }

  if (cleanLinks.length === 1) {
    const single = await placeSmmOrder({
      userId: params.userId,
      serviceIdentifier: params.serviceIdentifier,
      link: cleanLinks[0],
      quantity: params.quantity,
      comments: params.comments,
      couponCode: params.couponCode,
      source: params.source,
    });
    return {
      order: single.order,
      orders: [single.order],
      count: 1,
      totalCharged: single.order.totalPrice,
      balanceAfter: single.balanceAfter,
    };
  }

  // Upfront validation across all links before placing individual orders
  const resolved = await resolveOrderServiceAndPricing({
    userId: params.userId,
    serviceIdentifier: params.serviceIdentifier,
    quantity: params.quantity,
    comments: params.comments,
    couponCode: params.couponCode,
    orderCount: cleanLinks.length,
  });

  const totalRequired = roundInr(resolved.finalCharge * cleanLinks.length, 4);
  const [wallet, userDoc] = await Promise.all([
    Wallet.findOne({ userId: params.userId }).lean(),
    User.findById(params.userId).select("role").lean(),
  ]);
  const availableBalance = wallet?.balance ?? 0;
  const isAdminUser = userDoc?.role === "admin";
  if (!isAdminUser && availableBalance < totalRequired) {
    throw new OrderError(
      `Insufficient wallet balance for ${cleanLinks.length} links. Need ${formatInr(
        totalRequired
      )}, available ${formatInr(availableBalance)}.`,
      402
    );
  }

  const orders = [];
  let balanceAfter = availableBalance;
  let totalCharged = 0;

  for (const targetLink of cleanLinks) {
    const placed = await placeSmmOrder({
      userId: params.userId,
      serviceIdentifier: params.serviceIdentifier,
      link: targetLink,
      quantity: params.quantity,
      comments: params.comments,
      couponCode: params.couponCode,
      source: params.source,
    });
    orders.push(placed.order);
    balanceAfter = placed.balanceAfter;
    totalCharged = roundInr(totalCharged + placed.order.totalPrice, 4);
  }

  return {
    order: orders[0],
    orders,
    count: orders.length,
    totalCharged,
    balanceAfter,
  };
}

export async function requestOrderRefill(
  orderId: string,
  userId: Types.ObjectId,
  isAdmin = false
) {
  const order = await Order.findById(orderId);
  if (!order) throw new OrderError("Order not found", 404);
  if (!isAdmin && order.userId.toString() !== userId.toString()) {
    throw new OrderError("Access denied", 403);
  }
  if (!order.refillAvailable) {
    throw new OrderError("Refill is not enabled for this service", 400);
  }
  if (order.status !== "Completed" && order.status !== "Partial") {
    throw new OrderError(
      "Refill can only be requested on Completed or Partial orders",
      400
    );
  }
  if (order.refillStatus === "requested" || order.refillStatus === "processing") {
    throw new OrderError("A refill request is already active for this order", 400);
  }

  let providerRefillId = "manual";
  if (order.providerId && order.providerOrderId) {
    const provider = await Provider.findById(order.providerId);
    if (provider && provider.isActive) {
      providerRefillId = await submitProviderRefill(provider, order.providerOrderId);
    }
  }

  order.refillStatus = "requested";
  order.refillRequestedAt = new Date();
  order.providerRefillId = providerRefillId;
  order.statusHistory.push({
    status: order.status,
    note: `Refill requested (${providerRefillId})`,
    timestamp: new Date(),
  });
  await order.save();

  return order;
}

export async function requestOrderCancel(
  orderId: string,
  userId: Types.ObjectId,
  isAdmin = false
) {
  const order = await Order.findById(orderId);
  if (!order) throw new OrderError("Order not found", 404);
  if (!isAdmin && order.userId.toString() !== userId.toString()) {
    throw new OrderError("Access denied", 403);
  }
  if (!isAdmin && !order.cancelAvailable) {
    throw new OrderError("Cancellation is not supported for this service", 400);
  }
  if (
    order.status === "Completed" ||
    order.status === "Cancelled" ||
    order.status === "Refunded"
  ) {
    throw new OrderError(`Order is already ${order.status}`, 400);
  }

  if (order.providerId && order.providerOrderId) {
    const provider = await Provider.findById(order.providerId);
    if (!provider || !provider.isActive) {
      throw new OrderError("Mapped provider is unavailable for cancellation.", 400);
    }
    try {
      await submitProviderCancel(provider, order.providerOrderId);
    } catch (err) {
      throw new OrderError(
        err instanceof Error
          ? err.message
          : "Provider API rejected cancellation for this order.",
        400
      );
    }
  }

  // No wallet refund at cancel time. Refund is handled later by provider sync
  // once the status settles to Cancelled / Refunded / Partial.
  order.status = "Cancelled";
  order.cancelRequested = true;
  order.cancelRequestedAt = new Date();
  order.statusHistory.push({
    status: order.status,
    note: order.providerOrderId
      ? "Cancelled via provider API confirmation (no wallet refund yet)"
      : "Cancelled by user confirmation (no wallet refund yet)",
    timestamp: new Date(),
  });
  await order.save();
  return order;
}
