import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { OrderError, placeSmmOrder } from "@/lib/orders";
import { isValidObjectId } from "@/lib/utils";
import { Order } from "@/models";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  try {
    const original = await Order.findById(id);
    if (!original) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (original.userId.toString() !== auth.ctx.user._id.toString()) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const res = await placeSmmOrder({
      userId: auth.ctx.user._id,
      serviceIdentifier: original.publicServiceId,
      link: original.link,
      quantity: original.quantity,
      comments: original.comments,
      source: "web",
    });

    return NextResponse.json({
      order: res.order,
      message: `Order #${res.order.orderNumber} reordered successfully!`,
      balanceAfter: res.balanceAfter,
    });
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[API:Orders:Reorder]", err);
    return NextResponse.json({ error: "Unable to reorder." }, { status: 500 });
  }
}
