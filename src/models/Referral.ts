import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IReferral extends Document {
  referrerId: Types.ObjectId;
  referredUserId: Types.ObjectId;
  referralCode: string;
  commissionPercent: number;
  totalRewardEarned: number;
  status: "pending" | "credited";
  rewardTransactionId?: Types.ObjectId;
  creditedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const referralSchema = new Schema<IReferral>(
  {
    referrerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    referredUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    referralCode: { type: String, required: true, uppercase: true },
    commissionPercent: { type: Number, default: 5, min: 0 },
    totalRewardEarned: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["pending", "credited"], default: "pending" },
    rewardTransactionId: { type: Schema.Types.ObjectId, ref: "Transaction" },
    creditedAt: { type: Date },
  },
  { timestamps: true, collection: "Referrals" }
);

export const Referral: Model<IReferral> =
  mongoose.models.Referral || mongoose.model<IReferral>("Referral", referralSchema);
