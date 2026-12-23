import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type TransactionType =
  | "deposit"
  | "order_debit"
  | "order_refund"
  | "admin_credit"
  | "admin_debit"
  | "referral_bonus"
  | "promo_bonus";

export type PaymentMethod =
  | "razorpay"
  | "upi"
  | "gpay"
  | "phonepe"
  | "paytm"
  | "qr"
  | "wallet"
  | "admin"
  | "instagram_promo"
  | "youtube_promo";

export interface ITransaction extends Document {
  transactionId: string;
  userId: Types.ObjectId;
  walletId: Types.ObjectId;
  type: TransactionType;
  amount: number;
  feeAmount: number;
  bonusAmount: number;
  balanceBefore: number;
  balanceAfter: number;
  currency: string;
  paymentMethod: PaymentMethod;
  status: "pending" | "completed" | "failed" | "refunded";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  webhookEventId?: string;
  relatedOrderId?: Types.ObjectId;
  description: string;
  failureReason?: string;
  metadata?: Record<string, unknown>;
  createdByAdminId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    walletId: { type: Schema.Types.ObjectId, ref: "Wallet", required: true },
    type: {
      type: String,
      enum: [
        "deposit",
        "order_debit",
        "order_refund",
        "admin_credit",
        "admin_debit",
        "referral_bonus",
        "promo_bonus",
      ],
      required: true,
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    feeAmount: { type: Number, default: 0, min: 0 },
    bonusAmount: { type: Number, default: 0, min: 0 },
    balanceBefore: { type: Number, required: true, min: 0 },
    balanceAfter: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    paymentMethod: {
      type: String,
      enum: [
        "razorpay",
        "upi",
        "gpay",
        "phonepe",
        "paytm",
        "qr",
        "wallet",
        "admin",
        "instagram_promo",
        "youtube_promo",
      ],
      default: "wallet",
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "refunded"],
      default: "pending",
      index: true,
    },
    razorpayOrderId: { type: String, sparse: true, unique: true },
    razorpayPaymentId: { type: String, sparse: true, unique: true },
    razorpaySignature: { type: String },
    webhookEventId: { type: String, sparse: true, unique: true },
    relatedOrderId: { type: Schema.Types.ObjectId, ref: "Order" },
    description: { type: String, required: true, maxlength: 400 },
    failureReason: { type: String, default: "" },
    metadata: { type: Schema.Types.Mixed },
    createdByAdminId: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, collection: "Transactions" }
);

transactionSchema.index({ userId: 1, createdAt: -1 });

export const Transaction: Model<ITransaction> =
  mongoose.models.Transaction ||
  mongoose.model<ITransaction>("Transaction", transactionSchema);
