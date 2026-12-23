import mongoose, { Document, Model, Schema } from "mongoose";

export interface IAnnouncement extends Document {
  title: string;
  message: string;
  link?: string;
  isActive: boolean;
  showFrom: Date;
  showUntil: Date | null;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<IAnnouncement>(
  {
    title: { type: String, required: true, maxlength: 120 },
    message: { type: String, required: true, maxlength: 500 },
    link: { type: String, default: "", maxlength: 300 },
    isActive: { type: Boolean, default: true },
    showFrom: { type: Date, default: Date.now },
    showUntil: { type: Date, default: null },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true, collection: "Announcements" }
);

announcementSchema.index({ isActive: 1, showFrom: -1 });
announcementSchema.index({ createdAt: -1 });

export const Announcement: Model<IAnnouncement> =
  mongoose.models.Announcement ||
  mongoose.model<IAnnouncement>("Announcement", announcementSchema);
