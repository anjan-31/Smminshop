import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { withOptionalTransaction } from "@/lib/db";
import { calculateDepositBreakdown } from "@/lib/razorpay";
import { createAuditLog, getGlobalSettings } from "@/lib/settings";
import { formatInr, getClientIp, isValidObjectId, roundInr } from "@/lib/utils";
import { createNotification, processReferralRewardOnDeposit } from "@/lib/wallet";
import { Transaction, Wallet } from "@/models";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid transaction ID" }, { status: 400 });
  }

  try {
    const settings = await getGlobalSettings();

    const result = await withOptionalTransaction(async (session) => {
      const existing = await Transaction.findById(id).session(session ?? null);
      if (!existing) {
        return { error: "Transaction not found", status: 404 as const };
      }
      if (existing.type !== "deposit") {
        return {
          error: "Only deposit transactions can be manually approved.",
          status: 400 as const,
        };
      }
      if (existing.status === "completed") {
        return {
          error: "This deposit is already completed and credited.",
          status: 409 as const,
        };
      }

      const feePct = settings.depositFeePercent ?? 2;
      const bonusPct = settings.bonusPercentOnDeposit ?? 0;
      const breakdown = calculateDepositBreakdown(
        existing.amount,
        feePct,
        bonusPct
      );
      const { feeAmount, bonusAmount, netCredit } = breakdown;

      const updatedDesc =
        feeAmount > 0
          ? `Wallet top-up approved by Admin (Paid ${formatInr(existing.amount)}, ${feePct}% fee -${formatInr(feeAmount)} → Credited ${formatInr(netCredit)})`
          : `Wallet top-up approved by Admin (${formatInr(netCredit)})`;

      // Atomically transition pending/failed -> completed to prevent double-credit
      const claimed = await Transaction.findOneAndUpdate(
        {
          _id: existing._id,
          type: "deposit",
          status: { $in: ["pending", "failed"] },
        },
        {
          $set: {
            status: "completed",
            feeAmount,
            bonusAmount,
            description: updatedDesc,
            failureReason: "",
            metadata: {
              ...(existing.metadata || {}),
              approvedByAdmin: auth.ctx.user.email,
              approvedAt: new Date().toISOString(),
              grossPaidInr: existing.amount,
              feePercent: feePct,
              feeAmountInr: feeAmount,
              netCreditInr: netCredit,
            },
          },
        },
        { new: true, session: session ?? undefined }
      );

      if (!claimed) {
        return {
          error: "Transaction was already processed.",
          status: 409 as const,
        };
      }

      const updatedWallet = await Wallet.findOneAndUpdate(
        { userId: claimed.userId },
        {
          $inc: {
            balance: netCredit,
            totalDeposited: netCredit,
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
      const balanceBefore = roundInr(Math.max(0, balanceAfter - netCredit), 2);

      claimed.balanceBefore = balanceBefore;
      claimed.balanceAfter = balanceAfter;
      await claimed.save({ session: session ?? undefined });

      return {
        ok: true as const,
        transaction: claimed,
        netCredit,
        feeAmount,
        feePct,
      };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    await createNotification({
      userId: result.transaction.userId,
      type: "payment",
      title: "Deposit Approved",
      message:
        result.feeAmount > 0
          ? `${formatInr(result.netCredit)} credited to your wallet from your ${formatInr(result.transaction.amount)} deposit (${result.feePct}% fee: ${formatInr(result.feeAmount)}).`
          : `${formatInr(result.netCredit)} has been approved and credited to your wallet.`,
      link: "/dashboard/add-funds",
      sendEmailToo: true,
    });

    await processReferralRewardOnDeposit(
      result.transaction.userId,
      result.netCredit
    );

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_PAYMENT_APPROVED",
      targetType: "Transaction",
      targetId: id,
      details: {
        transactionId: result.transaction.transactionId,
        grossAmount: result.transaction.amount,
        netCredit: result.netCredit,
        feeAmount: result.feeAmount,
      },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({
      approved: true,
      creditedAmount: result.netCredit,
      message: `Approved! ${formatInr(result.netCredit)} credited to user's wallet.`,
    });
  } catch (err) {
    console.error("[Admin:Payments:Approve]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to approve transaction.",
      },
      { status: 500 }
    );
  }
}
