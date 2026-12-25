import mongoose, { Schema, type Document, type Model, Types } from "mongoose";

export type AutoOrderStatus = "active" | "completed" | "cancelled";

export interface IAutoOrder extends Document {
  userId: Types.ObjectId;
  serviceId: Types.ObjectId;
  publicServiceId: number;
  providerServiceId: string;
  serviceName: string;
  platform: string;
  link: string;
  quantityPerRun: number;
  intervalMinutes: number;
  startAt: Date;
  endAt: Date;
  nextRunAt: Date;
  lastRunAt: Date | null;
  totalRuns: number;
  runsCompleted: number;
  pricePerRun: number;
  totalPrepaid: number;
  refundedAmount: number;
  status: AutoOrderStatus;
  orderNumbers: number[];
  lastError: string;
  createdAt: Date;
  updatedAt: Date;
}

const AutoOrderSchema = new Schema<IAutoOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    publicServiceId: { type: Number, required: true },
    providerServiceId: { type: String, default: "" },
    serviceName: { type: String, required: true },
    platform: { type: String, required: true },
    link: { type: String, required: true },
    quantityPerRun: { type: Number, required: true, min: 1 },
    intervalMinutes: { type: Number, required: true, min: 15, max: 10080, default: 60 },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    nextRunAt: { type: Date, required: true, index: true },
    lastRunAt: { type: Date, default: null },
    totalRuns: { type: Number, required: true, min: 1 },
    runsCompleted: { type: Number, required: true, default: 0 },
    pricePerRun: { type: Number, required: true, min: 0 },
    totalPrepaid: { type: Number, required: true, min: 0 },
    refundedAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active",
      index: true,
    },
    orderNumbers: { type: [Number], default: [] },
    lastError: { type: String, default: "" },
  },
  { timestamps: true }
);

AutoOrderSchema.index({ status: 1, nextRunAt: 1 });
AutoOrderSchema.index({ userId: 1, createdAt: -1 });

export const AutoOrder: Model<IAutoOrder> =
  mongoose.models.AutoOrder ||
  mongoose.model<IAutoOrder>("AutoOrder", AutoOrderSchema);
