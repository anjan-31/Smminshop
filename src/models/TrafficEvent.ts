import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ITrafficEvent extends Document {
  sessionId: string;
  visitorId: string;
  userId?: Types.ObjectId | null;
  path: string;
  referrer: string;
  deviceType: "mobile" | "tablet" | "desktop";
  browser: string;
  os: string;
  country: string;
  city: string;
  ipAddress: string;
  createdAt: Date;
}

const trafficEventSchema = new Schema<ITrafficEvent>(
  {
    sessionId: { type: String, required: true, index: true, maxlength: 80 },
    visitorId: { type: String, required: true, index: true, maxlength: 80 },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    path: { type: String, required: true, index: true, maxlength: 300 },
    referrer: { type: String, default: "Direct", maxlength: 200 },
    deviceType: {
      type: String,
      enum: ["mobile", "tablet", "desktop"],
      default: "desktop",
    },
    browser: { type: String, default: "Other", maxlength: 50 },
    os: { type: String, default: "Other", maxlength: 50 },
    country: { type: String, default: "IN", maxlength: 20 },
    city: { type: String, default: "Unknown", maxlength: 80 },
    ipAddress: { type: String, default: "" },
    createdAt: {
      type: Date,
      default: Date.now,
      index: { expires: 90 * 24 * 60 * 60 }, // Auto-expire after 90 days
    },
  },
  { collection: "TrafficEvents" }
);

trafficEventSchema.index({ createdAt: -1, visitorId: 1 });

export const TrafficEvent: Model<ITrafficEvent> =
  mongoose.models.TrafficEvent ||
  mongoose.model<ITrafficEvent>("TrafficEvent", trafficEventSchema);
