import mongoose, { Document, Model, Schema } from "mongoose";
import { SUPPORTED_PLATFORMS, SupportedPlatform } from "@/lib/utils";

export interface ICategory extends Document {
  name: string;
  slug: string;
  platform: SupportedPlatform;
  description: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    platform: {
      type: String,
      enum: SUPPORTED_PLATFORMS,
      required: true,
      index: true,
    },
    description: { type: String, default: "", maxlength: 400 },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: "Categories" }
);

export const Category: Model<ICategory> =
  mongoose.models.Category || mongoose.model<ICategory>("Category", categorySchema);
