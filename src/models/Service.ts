import mongoose, { Document, Model, Schema, Types } from "mongoose";
import { SUPPORTED_PLATFORMS, SupportedPlatform } from "@/lib/utils";

export interface IService extends Document {
  serviceId: number;
  name: string;
  description: string;
  categoryId: Types.ObjectId;
  platform: SupportedPlatform;
  type: "default" | "custom_comments" | "package" | "drip_feed";
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
  providerRatePer1000: number;
  averageTime?: string;
  estimatedDelivery: string;
  refillAvailable: boolean;
  refillDays: number;
  cancelAvailable: boolean;
  status: "active" | "paused" | "disabled";
  providerId?: Types.ObjectId | null;
  providerServiceId?: string;
  comboItems?: {
    providerId?: Types.ObjectId | null;
    providerServiceId: string;
    quantity: number;
    label?: string;
  }[];
  isPopular: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
  {
    serviceId: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: "", maxlength: 1500 },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: SUPPORTED_PLATFORMS,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["default", "custom_comments", "package", "drip_feed"],
      default: "default",
    },
    minQuantity: { type: Number, required: true, min: 1 },
    maxQuantity: { type: Number, required: true, min: 1 },
    pricePer1000: { type: Number, required: true, min: 0.01 },
    providerRatePer1000: { type: Number, default: 0, min: 0 },
    averageTime: { type: String, default: "", maxlength: 120 },
    estimatedDelivery: { type: String, default: "0–1 Hour", maxlength: 120 },
    refillAvailable: { type: Boolean, default: false, index: true },
    refillDays: { type: Number, default: 30, min: 0 },
    cancelAvailable: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["active", "paused", "disabled"],
      default: "active",
      index: true,
    },
    providerId: { type: Schema.Types.ObjectId, ref: "Provider", default: null },
    providerServiceId: { type: String, default: "" },
    comboItems: {
      type: [
        {
          providerId: { type: Schema.Types.ObjectId, ref: "Provider", default: null },
          providerServiceId: { type: String, required: true },
          quantity: { type: Number, required: true, min: 1 },
          label: { type: String, default: "" },
        },
      ],
      default: [],
    },
    isPopular: { type: Boolean, default: false, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "Services" }
);

export const Service: Model<IService> =
  mongoose.models.Service || mongoose.model<IService>("Service", serviceSchema);
