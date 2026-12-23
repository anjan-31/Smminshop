import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ITicketMessage {
  senderId: Types.ObjectId;
  senderRole: "user" | "admin";
  senderName: string;
  message: string;
  createdAt: Date;
}

export interface ISupportTicket extends Document {
  ticketNumber: string;
  userId: Types.ObjectId;
  subject: string;
  category: "order" | "payment" | "api" | "service" | "account" | "other";
  relatedOrderId?: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "answered" | "customer_reply" | "closed";
  messages: ITicketMessage[];
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const supportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    category: {
      type: String,
      enum: ["order", "payment", "api", "service", "account", "other"],
      default: "other",
    },
    relatedOrderId: { type: String, default: "" },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      index: true,
    },
    status: {
      type: String,
      enum: ["open", "answered", "customer_reply", "closed"],
      default: "open",
      index: true,
    },
    messages: [
      {
        senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        senderRole: { type: String, enum: ["user", "admin"], required: true },
        senderName: { type: String, required: true },
        message: { type: String, required: true, maxlength: 3000 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true, collection: "SupportTickets" }
);

export const SupportTicket: Model<ISupportTicket> =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>("SupportTicket", supportTicketSchema);
