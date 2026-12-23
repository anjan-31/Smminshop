import mongoose, { Document, Model, Schema } from "mongoose";

export interface IAdminSetting extends Document {
  key: string;
  siteName: string;
  tagline: string;
  supportEmail: string;
  supportWhatsapp: string;
  instagramUrl: string;
  instagramFollowRewardEnabled: boolean;
  instagramFollowRewardInr: number;
  instagramGraphAccountId: string;
  instagramGraphTokenEncrypted: string;
  instagramLastVerifiedFollowers: number | null;
  instagramLastFollowerSyncAt: Date | null;
  smartComboEnabled: boolean;
  smartComboSourceServiceId: number;
  smartComboViewsServiceId: number;
  smartComboLikesServiceId: number;
  smartComboViewsBoostPercent: number;
  smartComboLikesBoostPercent: number;
  smartComboLikesToViewsRatioPercent: number;
  smartComboLegs: Array<{ label: string; serviceId: number; type: string }>;
  smartComboApiProvider:
    | "auto"
    | "rapidapi_ig_scraper"
    | "apify"
    | "meta_business_discovery"
    | "manual";
  smartComboRapidApiHost: string;
  smartComboApifyActorId: string;
  smartComboApiKeyEncrypted: string;
  youtubeUrl: string;
  youtubeChannelId: string;
  youtubeSubscribeRewardEnabled: boolean;
  youtubeSubscribeRewardInr: number;
  youtubeVerificationMode: "oauth_subscription" | "channel_count";
  youtubeApiKeyEncrypted: string;
  youtubeLastVerifiedSubscribers: number | null;
  youtubeLastSubscriberSyncAt: Date | null;
  announcementBanner: string;
  maintenanceMode: boolean;
  demoModeEnabled: boolean;
  razorpayEnabled: boolean;
  minDepositInr: number;
  maxDepositInr: number;
  depositFeePercent: number;
  bonusPercentOnDeposit: number;
  upiId: string;
  qrLabel: string;
  enabledPaymentMethods: string[];
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassEncrypted: string;
  smtpFrom: string;
  resendApiKeyEncrypted: string;
  resendFrom: string;
  smsProvider: "fast2sms" | "msg91" | "twilio";
  smsApiKeyEncrypted: string;
  smsSenderId: string;
  emailNotificationsEnabled: boolean;
  resellerApiEnabled: boolean;
  defaultApiRateLimitPerMin: number;
  referralCommissionPercent: number;
  minReferralDepositInr: number;
  lowBalanceThresholdInr: number;
  nextOrderNumber: number;
  nextServiceId: number;
  createdAt: Date;
  updatedAt: Date;
}

const adminSettingSchema = new Schema<IAdminSetting>(
  {
    key: { type: String, default: "global", unique: true },
    siteName: { type: String, default: "IND SMM" },
    tagline: {
      type: String,
      default: "India's Social Media Growth Partner — Fast Delivery & Best Prices",
    },
    supportEmail: { type: String, default: "indsmmshop@gmail.com" },
    supportWhatsapp: { type: String, default: "+91 94046 74152" },
    instagramUrl: {
      type: String,
      default: "https://www.instagram.com/indsmm.shop/",
    },
    instagramFollowRewardEnabled: { type: Boolean, default: true },
    instagramFollowRewardInr: { type: Number, default: 5, min: 0, max: 500 },
    instagramGraphAccountId: { type: String, default: "" },
    instagramGraphTokenEncrypted: { type: String, default: "" },
    instagramLastVerifiedFollowers: { type: Number, default: null },
    instagramLastFollowerSyncAt: { type: Date, default: null },
    smartComboEnabled: { type: Boolean, default: true },
    smartComboSourceServiceId: { type: Number, default: 6290, min: 1 },
    smartComboViewsServiceId: { type: Number, default: 5890, min: 1 },
    smartComboLikesServiceId: { type: Number, default: 6095, min: 1 },
    smartComboViewsBoostPercent: { type: Number, default: 10, min: 0, max: 500 },
    smartComboLikesBoostPercent: { type: Number, default: 10, min: 0, max: 500 },
  smartComboLikesToViewsRatioPercent: {
    type: Number,
    default: 10,
    min: 1,
    max: 100,
  },
  smartComboLegs: {
    type: [
      {
        label: { type: String, default: "" },
        serviceId: { type: Number, min: 1 },
        type: { type: String, enum: ["views", "likes", "followers", "comments", "other"], default: "other" },
      },
    ],
    default: [],
  },
  smartComboApiProvider: {
      type: String,
      enum: [
        "auto",
        "rapidapi_ig_scraper",
        "apify",
        "meta_business_discovery",
        "manual",
      ],
      default: "auto",
    },
    smartComboRapidApiHost: {
      type: String,
      default: "instagram-scraper-api2.p.rapidapi.com",
    },
    smartComboApifyActorId: {
      type: String,
      default: "apify~instagram-scraper",
    },
    smartComboApiKeyEncrypted: { type: String, default: "" },
    youtubeUrl: {
      type: String,
      default: "https://www.youtube.com/@AnjanZV/",
    },
    youtubeChannelId: {
      type: String,
      default: "UCMrEHA84BFtI3l5RRbkCT3g",
    },
    youtubeSubscribeRewardEnabled: { type: Boolean, default: true },
    youtubeSubscribeRewardInr: { type: Number, default: 5, min: 0, max: 500 },
    youtubeVerificationMode: {
      type: String,
      enum: ["oauth_subscription", "channel_count"],
      default: "oauth_subscription",
    },
    youtubeApiKeyEncrypted: { type: String, default: "" },
    youtubeLastVerifiedSubscribers: { type: Number, default: null },
    youtubeLastSubscriberSyncAt: { type: Date, default: null },
    announcementBanner: {
      type: String,
      default: "UPI, GPay, PhonePe, Paytm & QR wallet top-ups via Razorpay webhook verification.",
    },
    maintenanceMode: { type: Boolean, default: false },
    demoModeEnabled: { type: Boolean, default: false },
    razorpayEnabled: { type: Boolean, default: true },
    minDepositInr: { type: Number, default: 10, min: 1 },
    maxDepositInr: { type: Number, default: 100000, min: 10 },
    depositFeePercent: { type: Number, default: 2, min: 0, max: 50 },
    bonusPercentOnDeposit: { type: Number, default: 0, min: 0, max: 50 },
    upiId: { type: String, default: "indsmm@razorpay" },
    qrLabel: { type: String, default: "IndSmm Verified Merchant QR" },
    enabledPaymentMethods: {
      type: [String],
      default: ["upi", "gpay", "phonepe", "paytm", "qr"],
    },
    smtpHost: { type: String, default: "" },
    smtpPort: { type: Number, default: 587 },
    smtpUser: { type: String, default: "" },
    smtpPassEncrypted: { type: String, default: "" },
    smtpFrom: { type: String, default: "" },
    resendApiKeyEncrypted: { type: String, default: "" },
    resendFrom: { type: String, default: "" },
    smsProvider: {
      type: String,
      enum: ["fast2sms", "msg91", "twilio"],
      default: "fast2sms",
    },
    smsApiKeyEncrypted: { type: String, default: "" },
    smsSenderId: { type: String, default: "" },
    emailNotificationsEnabled: { type: Boolean, default: true },
    resellerApiEnabled: { type: Boolean, default: true },
    defaultApiRateLimitPerMin: { type: Number, default: 60, min: 5 },
    referralCommissionPercent: { type: Number, default: 5, min: 0, max: 50 },
    minReferralDepositInr: { type: Number, default: 100, min: 1 },
    lowBalanceThresholdInr: { type: Number, default: 50, min: 0 },
    nextOrderNumber: { type: Number, default: 100001 },
    nextServiceId: { type: Number, default: 1001 },
  },
  { timestamps: true, collection: "AdminSettings" }
);

if (
  mongoose.models.AdminSetting &&
  !mongoose.models.AdminSetting.schema.path("smartComboApiKeyEncrypted")
) {
  delete mongoose.models.AdminSetting;
}

export const AdminSetting: Model<IAdminSetting> =
  mongoose.models.AdminSetting ||
  mongoose.model<IAdminSetting>("AdminSetting", adminSettingSchema);
