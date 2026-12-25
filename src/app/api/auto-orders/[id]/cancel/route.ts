import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { formatInr, isValidObjectId, roundInr } from "@/lib/utils";
import { createNotification, creditWalletAtomic } from "@/lib/wallet";
import { AutoOrder } from "@/models";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid Auto Order ID." }, { status: 400 });
  }

  // Atomically cancel only if still active and owned by this user
  const cancelled = await AutoOrder.findOneAndUpdate(
    { _id: id, userId: auth.ctx.user._id, status: "active" },
    { $set: { status: "cancelled" } },
    { new: true }
  );

  if (!cancelled) {
    return NextResponse.json(
      { error: "Auto Order not found or already completed/cancelled." },
      { status: 404 }
    );
  }

  const remainingRuns = Math.max(0, cancelled.totalRuns - cancelled.runsCompleted);
  const isAdminUser = auth.ctx.user.role === "admin";
  const refundAmount = isAdminUser
    ? 0
    : roundInr(remainingRuns * cancelled.pricePerRun, 2);

  let balanceAfter: number | undefined;
  if (refundAmount > 0) {
    const credit = await creditWalletAtomic({
      userId: auth.ctx.user._id,
      amount: refundAmount,
      type: "order_refund",
      description: `Refund for ${remainingRuns} unspent Auto Order run(s) — ${cancelled.serviceName}`,
      metadata: {
        autoOrderId: String(cancelled._id),
        remainingRuns,
      },
    });
    balanceAfter = credit.wallet.balance;

    await AutoOrder.updateOne(
      { _id: cancelled._id },
      { $set: { refundedAmount: refundAmount } }
    );

    await createNotification({
      userId: auth.ctx.user._id,
      type: "order",
      title: "Auto Order Cancelled & Refunded",
      message: `Cancelled ${remainingRuns} remaining run(s). ${formatInr(refundAmount)} refunded to your wallet.`,
      link: "/dashboard/new-order?tab=auto-order",
    });
  }

  return NextResponse.json({
    ok: true,
    remainingRuns,
    refundAmount,
    balanceAfter,
    message:
      refundAmount > 0
        ? `Auto Order cancelled. ${formatInr(refundAmount)} refunded for ${remainingRuns} unspent run(s).`
        : "Auto Order cancelled.",
  });
}
