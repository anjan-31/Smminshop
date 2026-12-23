import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import {
  completeVerifiedRazorpayDeposit,
  markRazorpayDepositFailed,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";
    const webhookEventId = req.headers.get("x-razorpay-event-id") || "";

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 }
      );
    }

    await connectDB();
    const payload = JSON.parse(rawBody);
    const event = String(payload?.event || "");
    const paymentEntity = payload?.payload?.payment?.entity;

    if (
      (event === "payment.captured" || event === "order.paid") &&
      paymentEntity?.order_id &&
      paymentEntity?.id
    ) {
      await completeVerifiedRazorpayDeposit({
        razorpayOrderId: String(paymentEntity.order_id),
        razorpayPaymentId: String(paymentEntity.id),
        webhookEventId: webhookEventId || `${event}:${paymentEntity.id}`,
        capturedAmountPaise: Number(paymentEntity.amount),
        razorpayMethod: paymentEntity.method
          ? String(paymentEntity.method)
          : undefined,
      });
    } else if (event === "payment.failed" && paymentEntity?.order_id) {
      await markRazorpayDepositFailed({
        razorpayOrderId: String(paymentEntity.order_id),
        razorpayPaymentId: paymentEntity.id
          ? String(paymentEntity.id)
          : undefined,
        webhookEventId: webhookEventId || `${event}:${paymentEntity.id}`,
        reason:
          paymentEntity.error_description ||
          paymentEntity.error_reason ||
          "Payment failed at gateway",
      });
    }

    return NextResponse.json({ status: "ok" });
  } catch (err) {
    console.error("[Webhook:Razorpay]", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
