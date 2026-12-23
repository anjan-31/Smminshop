import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import {
  completeVerifiedRazorpayDeposit,
  fetchRazorpayPayment,
  markRazorpayDepositFailed,
  verifyRazorpayCheckoutSignature,
} from "@/lib/razorpay";
import { verifyPaymentSchema } from "@/lib/validation";
import { Transaction } from "@/models";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();

    // Handle explicit failure reporting from Razorpay checkout modal
    if (body?.failed && body?.razorpay_order_id) {
      const txn = await Transaction.findOne({
        razorpayOrderId: String(body.razorpay_order_id),
        userId: auth.ctx.user._id,
      });
      if (txn && txn.status === "pending") {
        await markRazorpayDepositFailed({
          razorpayOrderId: String(body.razorpay_order_id),
          razorpayPaymentId: body?.razorpay_payment_id
            ? String(body.razorpay_payment_id)
            : undefined,
          reason: body?.reason ? String(body.reason) : "Checkout payment failed",
        });
      }
      return NextResponse.json({ recorded: true });
    }

    const parsed = verifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment verification payload." },
        { status: 400 }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    // Ownership check
    const txn = await Transaction.findOne({
      razorpayOrderId: razorpay_order_id,
      userId: auth.ctx.user._id,
    });
    if (!txn) {
      return NextResponse.json(
        { error: "Payment order does not belong to this account." },
        { status: 404 }
      );
    }

    if (txn.status === "completed") {
      return NextResponse.json({
        verified: true,
        alreadyProcessed: true,
        message: "Payment already verified and credited to your wallet.",
      });
    }

    // Step 1: Verify cryptographic checkout signature
    const sigValid = verifyRazorpayCheckoutSignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!sigValid) {
      console.warn(
        "[Razorpay:Verify] Checkout signature mismatch; falling back to authoritative server-to-server Razorpay API verification.",
        { orderId: razorpay_order_id, paymentId: razorpay_payment_id }
      );
    }

    // Step 2: Authoritative server-to-server Razorpay API verification (NEVER trust frontend success alone)
    const remotePayment = await fetchRazorpayPayment(razorpay_payment_id);
    if (remotePayment.order_id !== razorpay_order_id) {
      return NextResponse.json(
        { error: "Payment order ID mismatch. Verification rejected." },
        { status: 400 }
      );
    }
    if (remotePayment.currency !== "INR") {
      return NextResponse.json(
        { error: "Invalid payment currency." },
        { status: 400 }
      );
    }
    if (remotePayment.status !== "captured") {
      if (!sigValid && remotePayment.status === "failed") {
        return NextResponse.json(
          { error: "Payment signature verification failed." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        {
          error: `Payment is currently "${remotePayment.status}". Funds will be credited automatically once captured via Razorpay webhook.`,
          pendingWebhook: true,
        },
        { status: 202 }
      );
    }

    const res = await completeVerifiedRazorpayDeposit({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      capturedAmountPaise: remotePayment.amount,
      razorpayMethod: remotePayment.method,
    });

    return NextResponse.json({
      verified: true,
      alreadyProcessed: res.alreadyProcessed,
      creditedAmount: "totalCredit" in res ? res.totalCredit : undefined,
      message:
        "totalCredit" in res && typeof res.totalCredit === "number"
          ? `Payment verified! ₹${res.totalCredit.toFixed(2)} credited to your wallet.`
          : "Payment verified and credited to your wallet.",
    });
  } catch (err) {
    console.error("[Razorpay:Verify]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Payment verification failed.",
      },
      { status: 500 }
    );
  }
}
