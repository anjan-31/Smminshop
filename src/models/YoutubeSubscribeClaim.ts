import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IYoutubeSubscribeClaim extends Document {
  userId: Types.ObjectId;
  email: string;
  phone: string;
  ipAddress: string;
  youtubeChannelId: string;
  youtubeHandle: string;
  verificationMethod: "oauth_subscription" | "channel_count";
  baselineSubscribers: number;
  verifiedSubscribers?: number;
  rewardAmountInr: number;
  status: "pending" | "claimed";
  startedAt: Date;
  claimedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const youtubeSubscribeClaimSchema = new Schema<IYoutubeSubscribeClaim>(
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
    youtubeChannelId: { type: String, default: "", trim: true, maxlength: 80 },
    youtubeHandle: { type: String, default: "", trim: true, maxlength: 80 },
    verificationMethod: {
      type: String,
      enum: ["oauth_subscription", "channel_count"],
      default: "oauth_subscription",
    },
    baselineSubscribers: { type: Number, default: 0, min: 0 },
    verifiedSubscribers: { type: Number, min: 0 },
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
  { timestamps: true, collection: "YoutubeSubscribeClaims" }
);

export const YoutubeSubscribeClaim: Model<IYoutubeSubscribeClaim> =
  mongoose.models.YoutubeSubscribeClaim ||
  mongoose.model<IYoutubeSubscribeClaim>(
    "YoutubeSubscribeClaim",
    youtubeSubscribeClaimSchema
  );
