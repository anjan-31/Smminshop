import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  phoneVerified: boolean;
  passwordHash?: string;
  googleId?: string;
  avatarUrl?: string;
  role: "user" | "admin";
  isVerified: boolean;
  verificationTokenHash?: string;
  verificationExpires?: Date;
  resetTokenHash?: string;
  resetExpires?: Date;
  isBlocked: boolean;
  blockReason?: string;
  referralCode: string;
  referredBy?: Types.ObjectId;
  sessionVersion: number;
  notificationPreferences: {
    emailOrders: boolean;
    emailTransactions: boolean;
    emailLowBalance: boolean;
  };
  lowBalanceAlertSentAt?: Date;
  instagramFollowBonusClaimed: boolean;
  instagramFollowPopupDismissed: boolean;
  instagramFollowHandle?: string;
  instagramFollowClaimedAt?: Date;
  youtubeSubscribeBonusClaimed: boolean;
  youtubeSubscribePopupDismissed: boolean;
  youtubeSubscribeChannelHandle?: string;
  youtubeSubscribeClaimedAt?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
      index: true,
    },
    phoneVerified: { type: Boolean, default: false },
    passwordHash: { type: String },
    googleId: { type: String, sparse: true, index: true },
    avatarUrl: { type: String },
    role: { type: String, enum: ["user", "admin"], default: "user", index: true },
    isVerified: { type: Boolean, default: false },
    verificationTokenHash: { type: String, index: true },
    verificationExpires: { type: Date },
    resetTokenHash: { type: String, index: true },
    resetExpires: { type: Date },
    isBlocked: { type: Boolean, default: false, index: true },
    blockReason: { type: String, default: "" },
    referralCode: { type: String, required: true, unique: true, uppercase: true },
    referredBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    sessionVersion: { type: Number, default: 1 },
    notificationPreferences: {
      emailOrders: { type: Boolean, default: true },
      emailTransactions: { type: Boolean, default: true },
      emailLowBalance: { type: Boolean, default: true },
    },
    lowBalanceAlertSentAt: { type: Date },
    instagramFollowBonusClaimed: { type: Boolean, default: false },
    instagramFollowPopupDismissed: { type: Boolean, default: false },
    instagramFollowHandle: { type: String, default: "", trim: true, maxlength: 60 },
    instagramFollowClaimedAt: { type: Date },
    youtubeSubscribeBonusClaimed: { type: Boolean, default: false },
    youtubeSubscribePopupDismissed: { type: Boolean, default: false },
    youtubeSubscribeChannelHandle: { type: String, default: "", trim: true, maxlength: 80 },
    youtubeSubscribeClaimedAt: { type: Date },
    lastLoginAt: { type: Date },
  },
  { timestamps: true, collection: "Users" }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);
