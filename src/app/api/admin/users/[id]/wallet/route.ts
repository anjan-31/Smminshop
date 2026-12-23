import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAuditLog } from "@/lib/settings";
import { formatInr, getClientIp, isValidObjectId } from "@/lib/utils";
import { adminWalletAdjustSchema } from "@/lib/validation";
import {
  createNotification,
  creditWalletAtomic,
  debitWalletAtomic,
} from "@/lib/wallet";
import { User } from "@/models";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }

  const targetUser = await User.findById(id);
  if (!targetUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = adminWalletAdjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid adjustment" },
        { status: 400 }
      );
    }

    const { action, amount, reason } = parsed.data;
    let newBalance = 0;
    let transactionId = "";

    if (action === "credit") {
      const res = await creditWalletAtomic({
        userId: targetUser._id,
        amount,
        type: "admin_credit",
        paymentMethod: "admin",
        description: `Admin credit: ${reason}`,
        createdByAdminId: auth.ctx.user._id,
      });
      newBalance = res.wallet.balance;
      transactionId = res.transaction.transactionId;
    } else {
      const res = await debitWalletAtomic({
        userId: targetUser._id,
        amount,
        type: "admin_debit",
        paymentMethod: "admin",
        description: `Admin debit: ${reason}`,
        createdByAdminId: auth.ctx.user._id,
      });
      if (!res) {
        return NextResponse.json(
          { error: "User does not have enough wallet balance for this debit." },
          { status: 400 }
        );
      }
      newBalance = res.wallet.balance;
      transactionId = res.transaction.transactionId;
    }

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action:
        action === "credit" ? "ADMIN_WALLET_CREDIT" : "ADMIN_WALLET_DEBIT",
      targetType: "Wallet",
      targetId: targetUser._id.toString(),
      details: {
        targetEmail: targetUser.email,
        amount,
        reason,
        newBalance,
        transactionId,
      },
      ipAddress: getClientIp(req.headers),
    });

    await createNotification({
      userId: targetUser._id,
      type: "payment",
      title:
        action === "credit"
          ? "Wallet Credited by Administrator"
          : "Wallet Adjusted by Administrator",
      message: `Your wallet was ${
        action === "credit" ? "credited" : "debited"
      } by ${formatInr(amount)}. Reason: ${reason}. New balance: ${formatInr(
        newBalance
      )}.`,
      link: "/dashboard/add-funds",
      sendEmailToo: true,
    });

    return NextResponse.json({
      newBalance,
      transactionId,
      message: `Successfully ${
        action === "credit" ? "credited" : "debited"
      } ${formatInr(amount)}.`,
    });
  } catch (err) {
    console.error("[Admin:WalletAdjust]", err);
    return NextResponse.json(
      { error: "Failed to adjust wallet balance." },
      { status: 500 }
    );
  }
}
