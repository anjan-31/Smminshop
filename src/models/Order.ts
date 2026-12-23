import mongoose, { Document, Model, Schema, Types } from "mongoose";
import { SupportedPlatform, SUPPORTED_PLATFORMS } from "@/lib/utils";

export const ORDER_STATUSES = [
  "Pending",
  "Processing",
  "In Progress",
  "Completed",
  "Partial",
  "Cancelled",
  "Refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IOrderStatusHistory {
  status: OrderStatus;
  note: string;
  timestamp: Date;
}

export interface IProviderSubOrder {
  providerServiceId: string;
  quantity: number;
  label?: string;
  providerOrderId: string;
  error?: string;
}

export interface IOrder extends Document {
  orderNumber: number;
  orderCode: string;
  userId: Types.ObjectId;
  serviceId: Types.ObjectId;
  publicServiceId: number;
  serviceName: string;
  platform: SupportedPlatform;
  link: string;
  comments?: string;
  quantity: number;
  unitPricePer1000: number;
  subtotal: number;
  discountAmount: number;
  totalPrice: number;
  couponCode?: string;
  status: OrderStatus;
  startCount: number;
  remains: number;
  providerId?: Types.ObjectId | null;
  providerOrderId?: string;
  providerSyncError?: string;
  providerSubOrders?: IProviderSubOrder[];
  awaitingProviderFunds?: boolean;
  providerRetryCount?: number;
  lastProviderRetryAt?: Date;
  refillAvailable: boolean;
  refillStatus: "none" | "requested" | "processing" | "completed" | "rejected";
  refillRequestedAt?: Date;
  providerRefillId?: string;
  cancelAvailable: boolean;
  cancelRequested: boolean;
  cancelRequestedAt?: Date;
  refundProcessed: boolean;
  refundAmount: number;
  source: "web" | "api";
  statusHistory: IOrderStatusHistory[];
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: Number, required: true, unique: true, index: true },
    orderCode: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    publicServiceId: { type: Number, required: true },
    serviceName: { type: String, required: true },
    platform: { type: String, enum: SUPPORTED_PLATFORMS, required: true, index: true },
    link: { type: String, required: true, trim: true, maxlength: 500 },
    comments: { type: String, default: "", maxlength: 100000 },
    quantity: { type: Number, required: true, min: 1 },
    unitPricePer1000: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    couponCode: { type: String, default: "" },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Pending",
      index: true,
    },
    startCount: { type: Number, default: 0 },
    remains: { type: Number, default: 0 },
    providerId: { type: Schema.Types.ObjectId, ref: "Provider", default: null },
    providerOrderId: { type: String, default: "", index: true },
    providerSyncError: { type: String, default: "" },
    providerSubOrders: {
      type: [
        {
          providerServiceId: { type: String, required: true },
          quantity: { type: Number, required: true, min: 1 },
          label: { type: String, default: "" },
          providerOrderId: { type: String, default: "" },
          error: { type: String, default: "" },
        },
      ],
      default: [],
    },
    awaitingProviderFunds: { type: Boolean, default: false, index: true },
    providerRetryCount: { type: Number, default: 0 },
    lastProviderRetryAt: { type: Date },
    refillAvailable: { type: Boolean, default: false },
    refillStatus: {
      type: String,
      enum: ["none", "requested", "processing", "completed", "rejected"],
      default: "none",
    },
    refillRequestedAt: { type: Date },
    providerRefillId: { type: String, default: "" },
    cancelAvailable: { type: Boolean, default: false },
    cancelRequested: { type: Boolean, default: false },
    cancelRequestedAt: { type: Date },
    refundProcessed: { type: Boolean, default: false },
    refundAmount: { type: Number, default: 0 },
    source: { type: String, enum: ["web", "api"], default: "web" },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES, required: true },
        note: { type: String, default: "" },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true, collection: "Orders" }
);

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, providerId: 1 });

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", orderSchema);
