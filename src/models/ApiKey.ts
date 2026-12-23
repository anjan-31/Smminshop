import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IApiUsageLog {
  action: string;
  statusCode: number;
  ipAddress: string;
  details: string;
  createdAt: Date;
}

export interface IApiKey extends Document {
  userId: Types.ObjectId;
  keyHash: string;
  keyPrefix: string;
  rateLimitPerMinute: number;
  totalRequests: number;
  lastUsedAt?: Date;
  isActive: boolean;
  usageLogs: IApiUsageLog[];
  createdAt: Date;
  updatedAt: Date;
}

const apiKeySchema = new Schema<IApiKey>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    keyHash: { type: String, required: true, unique: true, index: true },
    keyPrefix: { type: String, required: true },
    rateLimitPerMinute: { type: Number, default: 60, min: 1 },
    totalRequests: { type: Number, default: 0 },
    lastUsedAt: { type: Date },
    isActive: { type: Boolean, default: true },
    usageLogs: [
      {
        action: { type: String, required: true },
        statusCode: { type: Number, required: true },
        ipAddress: { type: String, default: "unknown" },
        details: { type: String, default: "" },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true, collection: "ApiKeys" }
);

export const ApiKey: Model<IApiKey> =
  mongoose.models.ApiKey || mongoose.model<IApiKey>("ApiKey", apiKeySchema);
