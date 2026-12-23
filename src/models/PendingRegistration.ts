import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IPendingRegistration extends Document {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  referralCode: string;
  referredBy?: Types.ObjectId | null;
  otpHash: string;
  deliveryChannel?: "sms" | "email";
  attempts: number;
  lastSentAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const pendingRegistrationSchema = new Schema<IPendingRegistration>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    referralCode: { type: String, default: "" },
    referredBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    otpHash: { type: String, required: true },
    deliveryChannel: { type: String, enum: ["sms", "email"], default: "sms" },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true, collection: "PendingRegistrations" }
);

export const PendingRegistration: Model<IPendingRegistration> =
  mongoose.models.PendingRegistration ||
  mongoose.model<IPendingRegistration>(
    "PendingRegistration",
    pendingRegistrationSchema
  );
