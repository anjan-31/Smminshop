import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import {
  calculateDepositBreakdown,
  createRazorpayOrder,
  isRazorpayConfigured,
} from "@/lib/razorpay";
import { getGlobalSettings } from "@/lib/settings";
import { roundInr } from "@/lib/utils";
import { createDepositSchema } from "@/lib/validation";
import { makeTransactionId } from "@/lib/wallet";
import { Transaction } from "@/models";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = createDepositSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid deposit request" },
        { status: 400 }
      );
    }

    const settings = await getGlobalSettings();
    if (!settings.razorpayEnabled || !isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Razorpay payment gateway is not configured on this server yet. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
        },
        { status: 503 }
      );
    }

    if (!settings.enabledPaymentMethods.includes(parsed.data.paymentMethod) &&
        parsed.data.paymentMethod !== "razorpay") {
      return NextResponse.json(
        { error: "Selected payment method is currently disabled by administrator." },
        { status: 400 }
      );
    }

    const amount = roundInr(parsed.data.amount, 2);
    if (amount < settings.minDepositInr) {
      return NextResponse.json(
        { error: `Minimum deposit amount is ₹${settings.minDepositInr}.` },
        { status: 400 }
      );
    }
    if (amount > settings.maxDepositInr) {
      return NextResponse.json(
        { error: `Maximum single deposit amount is ₹${settings.maxDepositInr}.` },
        { status: 400 }
      );
    }

    const breakdown = calculateDepositBreakdown(
      amount,
      settings.depositFeePercent ?? 2,
      settings.bonusPercentOnDeposit ?? 0
    );

    const txnId = makeTransactionId("DEP");
    const rzpOrder = await createRazorpayOrder({
      amountInr: amount,
      receipt: txnId,
      notes: {
        userId: auth.ctx.user._id.toString(),
        preferredMethod: parsed.data.paymentMethod,
        feePercent: String(breakdown.feePercent),
        netCreditInr: String(breakdown.netCredit),
      },
    });

    await Transaction.create({
      transactionId: txnId,
      userId: auth.ctx.user._id,
      walletId: auth.ctx.wallet._id,
      type: "deposit",
      amount,
      feeAmount: breakdown.feeAmount,
      bonusAmount: breakdown.bonusAmount,
      balanceBefore: auth.ctx.wallet.balance,
      balanceAfter: auth.ctx.wallet.balance,
      currency: "INR",
      paymentMethod: parsed.data.paymentMethod,
      status: "pending",
      razorpayOrderId: rzpOrder.id,
      description:
        breakdown.feeAmount > 0
          ? `Wallet top-up via ${parsed.data.paymentMethod.toUpperCase()} (${breakdown.feePercent}% gateway fee applies)`
          : `Wallet top-up via ${parsed.data.paymentMethod.toUpperCase()}`,
      metadata: {
        preferredMethod: parsed.data.paymentMethod,
        feePercent: breakdown.feePercent,
        expectedFeeAmount: breakdown.feeAmount,
        expectedNetCredit: breakdown.netCredit,
      },
    });

    return NextResponse.json({
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      transactionId: txnId,
      breakdown,
      prefill: {
        name: auth.ctx.user.name,
        email: auth.ctx.user.email,
      },
      siteName: settings.siteName || "IND SMM",
      logoUrl:
        process.env.NEXT_PUBLIC_APP_URL?.trim().startsWith("https://")
          ? `${process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/+$/, "")}/logo.png`
          : "https://indsmm.shop/logo.png",
    });
  } catch (err) {
    console.error("[Razorpay:CreateOrder]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to initiate payment order.",
      },
      { status: 500 }
    );
  }
}
