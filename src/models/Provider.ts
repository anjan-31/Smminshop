import mongoose, { Document, Model, Schema } from "mongoose";

export interface IProvider extends Document {
  name: string;
  apiUrl: string;
  apiKeyEncrypted: string;
  apiKeyHint: string;
  balance: number;
  currency: string;
  isActive: boolean;
  autoSyncServices: boolean;
  priceMultiplier: number;
  syncIntervalMinutes: number;
  targetPlatform?: string;
  syncOnlyExisting?: boolean;
  lastSyncAt?: Date;
  lastStatus?: string;
  lastServiceSyncAt?: Date;
  lastServiceSyncStatus?: string;
  syncedServicesCount?: number;
  serviceSyncLockedUntil?: Date | null;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const providerSchema = new Schema<IProvider>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    apiUrl: { type: String, required: true, trim: true },
    apiKeyEncrypted: { type: String, required: true },
    apiKeyHint: { type: String, default: "" },
    balance: { type: Number, default: 0 },
    currency: { type: String, default: "INR" },
    isActive: { type: Boolean, default: true, index: true },
    autoSyncServices: { type: Boolean, default: false, index: true },
    priceMultiplier: { type: Number, default: 3, min: 0.1, max: 100 },
    syncIntervalMinutes: { type: Number, default: 60, min: 5, max: 1440 },
    targetPlatform: { type: String, default: "" },
    syncOnlyExisting: { type: Boolean, default: false },
    lastSyncAt: { type: Date },
    lastStatus: { type: String, default: "Not tested" },
    lastServiceSyncAt: { type: Date, index: true },
    lastServiceSyncStatus: { type: String, default: "Not synced yet" },
    syncedServicesCount: { type: Number, default: 0 },
    serviceSyncLockedUntil: { type: Date, default: null },
    notes: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true, collection: "Providers" }
);

export const Provider: Model<IProvider> =
  mongoose.models.Provider || mongoose.model<IProvider>("Provider", providerSchema);
