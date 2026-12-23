import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IInstagramFollowClaim extends Document {
  userId: Types.ObjectId;
  email: string;
  phone: string;
  ipAddress: string;
  instagramUsername: string;
  baselineFollowers: number;
  verifiedFollowers?: number;
  rewardAmountInr: number;
  status: "pending" | "claimed";
  startedAt: Date;
  claimedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const instagramFollowClaimSchema = new Schema<IInstagramFollowClaim>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: "", trim: true, index: true },
    ipAddress: { type: String, default: "" },
    instagramUsername: { type: String, default: "", trim: true, maxlength: 60 },
    baselineFollowers: { type: Number, required: true, min: 0 },
    verifiedFollowers: { type: Number, min: 0 },
    rewardAmountInr: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "claimed"],
      default: "pending",
      index: true,
    },
    startedAt: { type: Date, required: true, default: Date.now },
    claimedAt: { type: Date },
  },
  { timestamps: true, collection: "InstagramFollowClaims" }
);

export const InstagramFollowClaim: Model<IInstagramFollowClaim> =
  mongoose.models.InstagramFollowClaim ||
  mongoose.model<IInstagramFollowClaim>(
    "InstagramFollowClaim",
    instagramFollowClaimSchema
  );
