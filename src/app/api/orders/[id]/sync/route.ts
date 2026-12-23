import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { syncOrderWithProvider } from "@/lib/providerClient";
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

  const order = await Order.findById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (
    auth.ctx.user.role !== "admin" &&
    order.userId.toString() !== auth.ctx.user._id.toString()
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const updated = await syncOrderWithProvider(order);
  return NextResponse.json({ order: updated });
}
