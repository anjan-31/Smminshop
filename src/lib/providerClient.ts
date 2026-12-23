import { Types } from "mongoose";
import { IOrder, IProvider, OrderStatus, Provider } from "@/models";
import { decryptSecret } from "./crypto";
import { roundInr } from "./utils";
import { createNotification, creditWalletAtomic } from "./wallet";

interface ProviderApiResponse {
  error?: string;
  [key: string]: unknown;
}

async function callProviderApi(
  provider: IProvider,
  params: Record<string, string | number>
): Promise<ProviderApiResponse> {
  const apiKey = decryptSecret(provider.apiKeyEncrypted);
  if (!apiKey) {
    throw new Error(`Provider "${provider.name}" has no API key configured.`);
  }

  const body = new URLSearchParams();
  body.set("key", apiKey);
  for (const [k, v] of Object.entries(params)) {
    body.set(k, String(v));
  }

  const controller = new AbortController();
  const timeoutMs = params.action === "services" ? 25000 : 15000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(provider.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      signal: controller.signal,
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || `Provider HTTP ${res.status}`);
    }
    if (data?.error) {
      throw new Error(String(data.error));
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchProviderBalance(provider: IProvider) {
  const data = await callProviderApi(provider, { action: "balance" });
  const balance = Number(data.balance ?? 0);
  const currency = String(data.currency || provider.currency || "INR");

  await Provider.findByIdAndUpdate(provider._id, {
    balance: Number.isFinite(balance) ? balance : 0,
    currency,
    lastSyncAt: new Date(),
    lastStatus: "Connected",
  });

  return { balance, currency };
}

export interface RemoteProviderService {
  service: string | number;
  name: string;
  type?: string;
  category?: string;
  rate: string | number;
  min: string | number;
  max: string | number;
  refill?: boolean | string | number;
  cancel?: boolean | string | number;
  description?: string;
  desc?: string;
  average_time?: string | number;
  dripfeed?: boolean | string | number;
}

export async function fetchProviderServices(
  provider: IProvider
): Promise<RemoteProviderService[]> {
  const data = await callProviderApi(provider, { action: "services" });
  if (!Array.isArray(data)) {
    throw new Error("Unexpected provider response: expected services array");
  }
  return data as RemoteProviderService[];
}

export async function submitProviderOrder(params: {
  provider: IProvider;
  providerServiceId: string;
  link: string;
  quantity: number;
  comments?: string;
}): Promise<string> {
  const payload: Record<string, string | number> = {
    action: "add",
    service: params.providerServiceId,
    link: params.link,
  };
  if (params.comments && params.comments.trim()) {
    payload.comments = params.comments;
  } else {
    payload.quantity = params.quantity;
  }

  const data = await callProviderApi(params.provider, payload);

  if (!data.order) {
    throw new Error("Provider did not return an order ID");
  }
  return String(data.order);
}

export async function submitProviderRefill(
  provider: IProvider,
  providerOrderId: string
): Promise<string> {
  const data = await callProviderApi(provider, {
    action: "refill",
    order: providerOrderId,
  });
  return String(data.refill ?? "requested");
}

export async function submitProviderCancel(
  provider: IProvider,
  providerOrderId: string
): Promise<boolean> {
  const data = await callProviderApi(provider, {
    action: "cancel",
    orders: providerOrderId,
  });

  if (Array.isArray(data)) {
    const first = data[0] as
      | { cancel?: number | boolean | { error?: string } }
      | undefined;
    if (
      first?.cancel &&
      typeof first.cancel === "object" &&
      "error" in first.cancel &&
      first.cancel.error
    ) {
      throw new Error(String(first.cancel.error));
    }
    if (first && first.cancel === false) {
      throw new Error("Provider rejected order cancellation.");
    }
  }

  return Boolean(data);
}

export function isInsufficientFundsError(message: string): boolean {
  const normalized = message.trim().toLowerCase();
  if (!normalized) return false;
  return (
    normalized.includes("not enough funds") ||
    normalized.includes("not enough balance") ||
    normalized.includes("insufficient fund") ||
    normalized.includes("insufficient balance") ||
    normalized.includes("low balance") ||
    normalized.includes("no balance") ||
    normalized.includes("balance is not enough") ||
    normalized.includes("funds on balance") ||
    normalized.includes("add funds") ||
    normalized.includes("out of balance") ||
    normalized.includes("insufficient credit")
  );
}

export function mapProviderStatus(rawStatus: string): OrderStatus {
  const normalized = rawStatus.trim().toLowerCase();
  if (normalized === "pending") return "Pending";
  if (normalized === "processing") return "Processing";
  if (normalized === "in progress" || normalized === "in_progress") return "In Progress";
  if (normalized === "completed" || normalized === "complete") return "Completed";
  if (normalized === "partial") return "Partial";
  if (normalized === "canceled" || normalized === "cancelled") return "Cancelled";
  if (normalized === "refunded") return "Refunded";
  return "Processing";
}

export async function syncOrderWithProvider(order: IOrder): Promise<IOrder> {
  if (!order.providerId || !order.providerOrderId) {
    return order;
  }

  const provider = await Provider.findById(order.providerId);
  if (!provider || !provider.isActive) {
    return order;
  }

  try {
    const data = await callProviderApi(provider, {
      action: "status",
      order: order.providerOrderId,
    });

    const mappedStatus = mapProviderStatus(String(data.status || order.status));
    const startCount = Number(data.start_count ?? order.startCount);
    const remains = Number(data.remains ?? order.remains);

    const statusChanged = mappedStatus !== order.status;
    order.status = mappedStatus;
    if (Number.isFinite(startCount)) order.startCount = startCount;
    if (Number.isFinite(remains)) order.remains = remains;
    order.providerSyncError = "";

    if (statusChanged) {
      order.statusHistory.push({
        status: mappedStatus,
        note: `Synced from provider ${provider.name}`,
        timestamp: new Date(),
      });
    }

    // Automatic proportional / full refund if provider cancelled/refunded/partial
    if (
      !order.refundProcessed &&
      (mappedStatus === "Cancelled" ||
        mappedStatus === "Refunded" ||
        (mappedStatus === "Partial" && remains > 0 && order.quantity > 0))
    ) {
      let refundAmt = order.totalPrice;
      if (mappedStatus === "Partial") {
        const ratio = Math.min(1, Math.max(0, remains / order.quantity));
        refundAmt = roundInr(order.totalPrice * ratio, 2);
      }

      if (refundAmt > 0) {
        await creditWalletAtomic({
          userId: order.userId as Types.ObjectId,
          amount: refundAmt,
          type: "order_refund",
          paymentMethod: "wallet",
          relatedOrderId: order._id,
          description: `Automatic refund (${mappedStatus}) for order #${order.orderNumber}`,
        });
        order.refundProcessed = true;
        order.refundAmount = refundAmt;
      }
    }

    await order.save();

    if (statusChanged) {
      await createNotification({
        userId: order.userId as Types.ObjectId,
        type: "order",
        title: `Order #${order.orderNumber} is ${mappedStatus}`,
        message: `Your order for ${order.serviceName} moved to status: ${mappedStatus}.`,
        link: "/dashboard/orders",
        sendEmailToo: mappedStatus === "Completed" || mappedStatus === "Cancelled",
      });
    }

    return order;
  } catch (err) {
    order.providerSyncError =
      err instanceof Error ? err.message : "Provider sync failed";
    await order.save();
    return order;
  }
}
