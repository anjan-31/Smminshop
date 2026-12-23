import crypto from "crypto";
import { Transaction, Wallet } from "@/models";
import { safeEqual } from "./crypto";
import { withOptionalTransaction } from "./db";
import { getGlobalSettings } from "./settings";
import { formatInr, roundInr } from "./utils";
import { createNotification, processReferralRewardOnDeposit } from "./wallet";

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

function getRazorpayAuthHeader(): string {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured.");
  }
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}) {
  const amountPaise = Math.round(params.amountInr * 100);
  if (amountPaise < 100) {
    throw new Error("Minimum amount for Razorpay order is ₹1 (100 paise).");
  }

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: getRazorpayAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || "Failed to create Razorpay order");
  }

  return data as {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
    status: string;
  };
}

export async function fetchRazorpayPayment(paymentId: string) {
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
    headers: {
      Authorization: getRazorpayAuthHeader(),
    },
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || "Failed to fetch Razorpay payment");
  }

  return data as {
    id: string;
    amount: number;
    currency: string;
    status: string;
    order_id: string;
    method?: string;
    error_description?: string;
  };
}

export function verifyRazorpayCheckoutSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) return false;
  const orderId = String(params.razorpayOrderId || "").trim();
  const paymentId = String(params.razorpayPaymentId || "").trim();
  const signature = String(params.razorpaySignature || "").trim().toLowerCase();
  if (!orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return safeEqual(expected, signature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  return safeEqual(expected, signatureHeader);
}

export function calculateDepositBreakdown(
  grossAmountInr: number,
  feePercent = 2,
  bonusPercent = 0
) {
  const gross = roundInr(Math.max(0, Number(grossAmountInr) || 0), 2);
  const feePct = Math.min(50, Math.max(0, Number(feePercent) || 0));
  const bonusPct = Math.min(50, Math.max(0, Number(bonusPercent) || 0));
  const feeAmount = feePct > 0 ? roundInr((gross * feePct) / 100, 2) : 0;
  const bonusAmount = bonusPct > 0 ? roundInr((gross * bonusPct) / 100, 2) : 0;
  const netCredit = Math.max(0.01, roundInr(gross - feeAmount + bonusAmount, 2));
  return {
    grossAmount: gross,
    feePercent: feePct,
    feeAmount,
    bonusAmount,
    netCredit,
  };
}

export async function completeVerifiedRazorpayDeposit(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string;
  webhookEventId?: string;
  capturedAmountPaise?: number;
  razorpayMethod?: string;
}) {
  // Duplicate event prevention
  if (params.webhookEventId) {
    const existingEvent = await Transaction.findOne({
      webhookEventId: params.webhookEventId,
    });
    if (existingEvent) {
      return { alreadyProcessed: true, transaction: existingEvent };
    }
  }

  const existingByPayment = await Transaction.findOne({
    razorpayPaymentId: params.razorpayPaymentId,
    status: "completed",
  });
  if (existingByPayment) {
    return { alreadyProcessed: true, transaction: existingByPayment };
  }

  const settings = await getGlobalSettings();

  const result = await withOptionalTransaction(async (session) => {
    const pendingTxn = await Transaction.findOne({
      razorpayOrderId: params.razorpayOrderId,
    }).session(session ?? null);

    if (!pendingTxn) {
      throw new Error(`No transaction found for Razorpay order ${params.razorpayOrderId}`);
    }

    if (pendingTxn.status === "completed") {
      return { alreadyProcessed: true, transaction: pendingTxn };
    }

    const expectedPaise = Math.round(pendingTxn.amount * 100);
    if (
      typeof params.capturedAmountPaise === "number" &&
      params.capturedAmountPaise !== expectedPaise
    ) {
      throw new Error(
        `Amount mismatch: expected ${expectedPaise} paise, got ${params.capturedAmountPaise} paise`
      );
    }

    const feePct = settings.depositFeePercent ?? 2;
    const bonusPct = settings.bonusPercentOnDeposit ?? 0;
    const breakdown = calculateDepositBreakdown(
      pendingTxn.amount,
      feePct,
      bonusPct
    );
    const { feeAmount, bonusAmount, netCredit } = breakdown;
    const totalCredit = netCredit;

    const methodLabel = String(
      (pendingTxn.metadata as { preferredMethod?: string } | undefined)
        ?.preferredMethod ||
        params.razorpayMethod ||
        "UPI"
    ).toUpperCase();

    const updatedDesc =
      feeAmount > 0
        ? `Wallet top-up via ${methodLabel} (Paid ${formatInr(pendingTxn.amount)}, ${feePct}% fee -${formatInr(feeAmount)} → Credited ${formatInr(totalCredit)})`
        : `Wallet top-up via ${methodLabel}`;

    // Atomically transition pending/failed -> completed so concurrent webhook/verify cannot double-credit
    const claimedTxn = await Transaction.findOneAndUpdate(
      {
        _id: pendingTxn._id,
        status: { $in: ["pending", "failed"] },
      },
      {
        $set: {
          status: "completed",
          razorpayPaymentId: params.razorpayPaymentId,
          ...(params.razorpaySignature
            ? { razorpaySignature: params.razorpaySignature }
            : {}),
          ...(params.webhookEventId ? { webhookEventId: params.webhookEventId } : {}),
          feeAmount,
          bonusAmount,
          description: updatedDesc,
          metadata: {
            ...(pendingTxn.metadata || {}),
            razorpayMethod: params.razorpayMethod || "upi",
            grossPaidInr: pendingTxn.amount,
            feePercent: feePct,
            feeAmountInr: feeAmount,
            netCreditInr: totalCredit,
            verifiedAt: new Date().toISOString(),
          },
        },
      },
      { new: true, session: session ?? undefined }
    );

    if (!claimedTxn) {
      const done = await Transaction.findById(pendingTxn._id).session(session ?? null);
      return { alreadyProcessed: true, transaction: done };
    }

    const updatedWallet = await Wallet.findOneAndUpdate(
      { userId: claimedTxn.userId },
      {
        $inc: {
          balance: totalCredit,
          totalDeposited: totalCredit,
        },
        $setOnInsert: { currency: "INR" },
      },
      { upsert: true, new: true, session: session ?? undefined }
    );

    const balanceAfter = roundInr(updatedWallet.balance, 2);
    if (balanceAfter !== updatedWallet.balance) {
      updatedWallet.balance = balanceAfter;
      await updatedWallet.save({ session: session ?? undefined });
    }
    const balanceBefore = roundInr(Math.max(0, balanceAfter - totalCredit), 2);

    claimedTxn.balanceBefore = balanceBefore;
    claimedTxn.balanceAfter = balanceAfter;
    await claimedTxn.save({ session: session ?? undefined });

    return {
      alreadyProcessed: false,
      transaction: claimedTxn,
      totalCredit,
      feeAmount,
      feePercent: feePct,
    };
  });

  if (!result.alreadyProcessed && result.transaction) {
    const creditVal = result.totalCredit ?? result.transaction.amount;
    const feeVal = result.feeAmount ?? result.transaction.feeAmount ?? 0;
    const feePct = result.feePercent ?? 2;
    await createNotification({
      userId: result.transaction.userId,
      type: "payment",
      title: "Wallet Top-up Successful",
      message:
        feeVal > 0
          ? `${formatInr(creditVal)} credited from your ${formatInr(result.transaction.amount)} Razorpay deposit (${feePct}% gateway fee: ${formatInr(feeVal)}, Ref: ${params.razorpayPaymentId}).`
          : `${formatInr(creditVal)} has been verified and credited to your wallet (Ref: ${params.razorpayPaymentId}).`,
      link: "/dashboard/add-funds",
      sendEmailToo: true,
    });

    await processReferralRewardOnDeposit(
      result.transaction.userId,
      creditVal
    );
  }

  return result;
}

export async function markRazorpayDepositFailed(params: {
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  webhookEventId?: string;
  reason?: string;
}) {
  const existing = await Transaction.findOne({
    razorpayOrderId: params.razorpayOrderId,
  });
  if (!existing || existing.status === "completed") return existing;

  const updated = await Transaction.findOneAndUpdate(
    { _id: existing._id, status: "pending" },
    {
      $set: {
        status: "failed",
        ...(params.razorpayPaymentId
          ? { razorpayPaymentId: params.razorpayPaymentId }
          : {}),
        ...(params.webhookEventId ? { webhookEventId: params.webhookEventId } : {}),
        failureReason: params.reason || "Payment failed or cancelled",
      },
    },
    { new: true }
  );

  if (updated) {
    await createNotification({
      userId: updated.userId,
      type: "payment",
      title: "Deposit Payment Failed",
      message: `Your deposit of ${formatInr(updated.amount)} failed${
        params.reason ? `: ${params.reason}` : "."
      }`,
      link: "/dashboard/add-funds",
      sendEmailToo: true,
    });
  }

  return updated;
}
