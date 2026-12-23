import { ClientSession, Types } from "mongoose";
import {
  Notification,
  PaymentMethod,
  Referral,
  Transaction,
  TransactionType,
  User,
  Wallet,
} from "@/models";
import { generateRandomToken } from "./crypto";
import { buildBrandedEmailHtml, sendEmail } from "./mailer";
import { getGlobalSettings } from "./settings";
import { formatInr, roundInr } from "./utils";

export function makeTransactionId(prefix = "TXN"): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = generateRandomToken(3).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

export async function createNotification(params: {
  userId: Types.ObjectId;
  type: "order" | "payment" | "low_balance" | "support" | "system" | "referral";
  title: string;
  message: string;
  link?: string;
  sendEmailToo?: boolean;
}) {
  try {
    let emailSent = false;

    if (params.sendEmailToo) {
      const [user, settings] = await Promise.all([
        User.findById(params.userId),
        getGlobalSettings(),
      ]);

      if (user && user.email) {
        const allow =
          (params.type === "order" && user.notificationPreferences?.emailOrders) ||
          (params.type === "payment" && user.notificationPreferences?.emailTransactions) ||
          (params.type === "low_balance" &&
            user.notificationPreferences?.emailLowBalance) ||
          params.type === "support" ||
          params.type === "referral";

        if (allow) {
          const appUrl =
            process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
          const res = await sendEmail({
            to: user.email,
            subject: `[${settings.siteName}] ${params.title}`,
            html: buildBrandedEmailHtml({
              siteName: settings.siteName,
              title: params.title,
              greeting: `Hi ${user.name},`,
              bodyHtml: `<p>${params.message}</p>`,
              ctaLabel: params.link ? "Open Dashboard" : undefined,
              ctaUrl: params.link ? `${appUrl}${params.link}` : undefined,
            }),
          });
          emailSent = res.sent;
        }
      }
    }

    await Notification.create({
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link ?? "",
      isRead: false,
      emailSent,
    });
  } catch (err) {
    console.error("[Notification] Error creating notification:", err);
  }
}

export async function checkAndNotifyLowBalance(
  userId: Types.ObjectId,
  newBalance: number
) {
  try {
    const settings = await getGlobalSettings();
    if (
      settings.lowBalanceThresholdInr <= 0 ||
      newBalance >= settings.lowBalanceThresholdInr
    ) {
      return;
    }

    const user = await User.findById(userId);
    if (!user) return;

    const now = new Date();
    const twentyFourHoursMs = 24 * 60 * 60 * 1000;
    if (
      user.lowBalanceAlertSentAt &&
      now.getTime() - user.lowBalanceAlertSentAt.getTime() < twentyFourHoursMs
    ) {
      return;
    }

    user.lowBalanceAlertSentAt = now;
    await user.save();

    await createNotification({
      userId,
      type: "low_balance",
      title: "Low Wallet Balance Alert",
      message: `Your wallet balance is ${formatInr(
        newBalance
      )}, which is below ${formatInr(
        settings.lowBalanceThresholdInr
      )}. Add funds to avoid order interruptions.`,
      link: "/dashboard/add-funds",
      sendEmailToo: true,
    });
  } catch (err) {
    console.error("[Wallet] Low balance alert error:", err);
  }
}

export async function debitWalletAtomic(params: {
  userId: Types.ObjectId;
  amount: number;
  type: Extract<TransactionType, "order_debit" | "admin_debit">;
  paymentMethod?: PaymentMethod;
  description: string;
  relatedOrderId?: Types.ObjectId;
  createdByAdminId?: Types.ObjectId;
  metadata?: Record<string, unknown>;
  session?: ClientSession | null;
}) {
  const debitAmount = roundInr(params.amount, 2);
  if (debitAmount <= 0) {
    throw new Error("Debit amount must be positive");
  }

  const updateInc: Record<string, number> = {
    balance: -debitAmount,
  };
  if (params.type === "order_debit") {
    updateInc.totalSpent = debitAmount;
  }

  const updatedWallet = await Wallet.findOneAndUpdate(
    {
      userId: params.userId,
      balance: { $gte: debitAmount },
    },
    { $inc: updateInc },
    { new: true, session: params.session ?? undefined }
  );

  if (!updatedWallet) {
    return null;
  }

  const cleanBalanceAfter = roundInr(updatedWallet.balance, 2);
  if (cleanBalanceAfter !== updatedWallet.balance) {
    updatedWallet.balance = cleanBalanceAfter;
    await updatedWallet.save({ session: params.session ?? undefined });
  }

  const balanceBefore = roundInr(cleanBalanceAfter + debitAmount, 2);

  const [txn] = await Transaction.create(
    [
      {
        transactionId: makeTransactionId("DEB"),
        userId: params.userId,
        walletId: updatedWallet._id,
        type: params.type,
        amount: debitAmount,
        bonusAmount: 0,
        balanceBefore,
        balanceAfter: cleanBalanceAfter,
        currency: "INR",
        paymentMethod: params.paymentMethod ?? "wallet",
        status: "completed",
        relatedOrderId: params.relatedOrderId,
        description: params.description,
        metadata: params.metadata,
        createdByAdminId: params.createdByAdminId,
      },
    ],
    { session: params.session ?? undefined }
  );

  return { wallet: updatedWallet, transaction: txn };
}

export async function creditWalletAtomic(params: {
  userId: Types.ObjectId;
  amount: number;
  bonusAmount?: number;
  type: Extract<
    TransactionType,
    "deposit" | "order_refund" | "admin_credit" | "referral_bonus" | "promo_bonus"
  >;
  paymentMethod?: PaymentMethod;
  description: string;
  relatedOrderId?: Types.ObjectId;
  createdByAdminId?: Types.ObjectId;
  metadata?: Record<string, unknown>;
  session?: ClientSession | null;
}) {
  const baseAmount = roundInr(params.amount, 2);
  const bonus = roundInr(params.bonusAmount ?? 0, 2);
  const totalCredit = roundInr(baseAmount + bonus, 2);

  if (totalCredit <= 0) {
    throw new Error("Credit amount must be positive");
  }

  const updateInc: Record<string, number> = {
    balance: totalCredit,
  };
  if (params.type === "deposit") {
    updateInc.totalDeposited = totalCredit;
  } else if (params.type === "order_refund") {
    updateInc.totalRefunded = totalCredit;
  }

  const updatedWallet = await Wallet.findOneAndUpdate(
    { userId: params.userId },
    {
      $inc: updateInc,
      $setOnInsert: { currency: "INR" },
    },
    { upsert: true, new: true, session: params.session ?? undefined }
  );

  const cleanBalanceAfter = roundInr(updatedWallet.balance, 2);
  if (cleanBalanceAfter !== updatedWallet.balance) {
    updatedWallet.balance = cleanBalanceAfter;
    await updatedWallet.save({ session: params.session ?? undefined });
  }

  const balanceBefore = roundInr(Math.max(0, cleanBalanceAfter - totalCredit), 2);

  const [txn] = await Transaction.create(
    [
      {
        transactionId: makeTransactionId("CRD"),
        userId: params.userId,
        walletId: updatedWallet._id,
        type: params.type,
        amount: baseAmount,
        bonusAmount: bonus,
        balanceBefore,
        balanceAfter: cleanBalanceAfter,
        currency: "INR",
        paymentMethod: params.paymentMethod ?? "admin",
        status: "completed",
        relatedOrderId: params.relatedOrderId,
        description: params.description,
        metadata: params.metadata,
        createdByAdminId: params.createdByAdminId,
      },
    ],
    { session: params.session ?? undefined }
  );

  return { wallet: updatedWallet, transaction: txn };
}

export async function processReferralRewardOnDeposit(
  referredUserId: Types.ObjectId,
  depositAmount: number
) {
  try {
    const settings = await getGlobalSettings();
    if (
      settings.referralCommissionPercent <= 0 ||
      depositAmount < settings.minReferralDepositInr
    ) {
      return;
    }

    const referral = await Referral.findOne({
      referredUserId,
      status: "pending",
    });
    if (!referral) return;

    const commission = roundInr(
      (depositAmount * settings.referralCommissionPercent) / 100,
      2
    );
    if (commission <= 0) return;

    // Atomically mark referral credited to avoid duplicate payouts
    const claimed = await Referral.findOneAndUpdate(
      { _id: referral._id, status: "pending" },
      {
        $set: {
          status: "credited",
          commissionPercent: settings.referralCommissionPercent,
          totalRewardEarned: commission,
          creditedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!claimed) return;

    const { transaction } = await creditWalletAtomic({
      userId: claimed.referrerId,
      amount: commission,
      type: "referral_bonus",
      paymentMethod: "wallet",
      description: `Referral commission (${settings.referralCommissionPercent}%) from first verified deposit`,
    });

    claimed.rewardTransactionId = transaction._id;
    await claimed.save();

    await createNotification({
      userId: claimed.referrerId,
      type: "referral",
      title: "Referral Commission Credited!",
      message: `You earned ${formatInr(commission)} referral bonus from an invited user's first deposit.`,
      link: "/dashboard/referrals",
      sendEmailToo: true,
    });
  } catch (err) {
    console.error("[Referral] Failed to process referral bonus:", err);
  }
}
