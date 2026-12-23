import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { requireAdmin } from "@/lib/auth";
import { dispatchOrderToProvider } from "@/lib/orders";
import { syncOrderWithProvider } from "@/lib/providerClient";
import { createAuditLog } from "@/lib/settings";
import { formatInr, getClientIp, isValidObjectId, roundInr } from "@/lib/utils";
import { createNotification, creditWalletAtomic } from "@/lib/wallet";
import { Order, ORDER_STATUSES, OrderStatus } from "@/models";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const order = await Order.findById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const body = await req.json();

  if (body?.action === "sync") {
    const updated = await syncOrderWithProvider(order);
    return NextResponse.json({ order: updated });
  }

  if (body?.action === "forward") {
    const result = await dispatchOrderToProvider(order, { isAdminManual: true });
    if (!result.dispatched) {
      return NextResponse.json(
        {
          error:
            result.error ||
            "Could not forward order to provider. Please check provider status and balance.",
          awaitingFunds: result.awaitingFunds,
        },
        { status: result.awaitingFunds ? 402 : 400 }
      );
    }
    return NextResponse.json({
      order,
      message: `Forwarded (#${result.providerOrderId})`,
    });
  }

  const nextStatus = body.status as OrderStatus | undefined;
  if (nextStatus && !ORDER_STATUSES.includes(nextStatus)) {
    return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
  }

  if (typeof body.startCount === "number") {
    order.startCount = Math.max(0, body.startCount);
  }
  if (typeof body.remains === "number") {
    order.remains = Math.max(0, body.remains);
  }
  if (body.refillStatus) {
    order.refillStatus = body.refillStatus;
  }

  if (nextStatus && nextStatus !== order.status) {
    order.status = nextStatus;
    if (nextStatus === "Completed") {
      order.remains = 0;
    }
    order.statusHistory.push({
      status: nextStatus,
      note: String(body.note || `Status updated by admin (${auth.ctx.user.email})`),
      timestamp: new Date(),
    });

    if (
      !order.refundProcessed &&
      (nextStatus === "Cancelled" ||
        nextStatus === "Refunded" ||
        (nextStatus === "Partial" && order.remains > 0))
    ) {
      let refundAmt = order.totalPrice;
      if (nextStatus === "Partial") {
        const ratio = Math.min(1, Math.max(0, order.remains / order.quantity));
        refundAmt = roundInr(order.totalPrice * ratio, 2);
      }
      if (refundAmt > 0) {
        await creditWalletAtomic({
          userId: order.userId as Types.ObjectId,
          amount: refundAmt,
          type: "order_refund",
          paymentMethod: "wallet",
          relatedOrderId: order._id,
          createdByAdminId: auth.ctx.user._id,
          description: `Refund (${nextStatus}) for Order #${order.orderNumber}`,
        });
        order.refundProcessed = true;
        order.refundAmount = refundAmt;
      }
    }

    await createNotification({
      userId: order.userId as Types.ObjectId,
      type: "order",
      title: `Order #${order.orderNumber} Updated: ${nextStatus}`,
      message: `Your order for ${order.serviceName} is now ${nextStatus}${
        order.refundProcessed ? ` (${formatInr(order.refundAmount)} refunded)` : ""
      }.`,
      link: "/dashboard/orders",
      sendEmailToo: true,
    });
  }

  await order.save();

  await createAuditLog({
    actorId: auth.ctx.user._id,
    actorEmail: auth.ctx.user.email,
    actorRole: auth.ctx.user.role,
    action: "ADMIN_ORDER_UPDATE",
    targetType: "Order",
    targetId: order._id.toString(),
    details: {
      orderNumber: order.orderNumber,
      status: order.status,
      refundProcessed: order.refundProcessed,
      refundAmount: order.refundAmount,
    },
    ipAddress: getClientIp(req.headers),
  });

  return NextResponse.json({ order, message: "Order updated." });
}
