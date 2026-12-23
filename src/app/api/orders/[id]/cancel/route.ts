import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { OrderError, requestOrderCancel } from "@/lib/orders";
import { isValidObjectId } from "@/lib/utils";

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
    const order = await requestOrderCancel(
      id,
      auth.ctx.user._id,
      auth.ctx.user.role === "admin"
    );
    return NextResponse.json({
      order,
      message: `Order #${order.orderNumber} cancelled.`,
    });
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Cancellation request failed." }, { status: 500 });
  }
}
