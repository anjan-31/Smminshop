import {
  AdminSetting,
  Category,
  Coupon,
  Service,
  User,
  Wallet,
} from "@/models";
import { generateReferralCode, hashPassword } from "./crypto";
import { connectDB } from "./db";
import { SupportedPlatform } from "./utils";

interface SeedCategoryDef {
  name: string;
  slug: string;
  platform: SupportedPlatform;
  description: string;
  sortOrder: number;
}

export interface SeedServiceDef {
  serviceId: number;
  name: string;
  description: string;
  categorySlug: string;
  platform: SupportedPlatform;
  type: "default" | "custom_comments" | "package" | "drip_feed";
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
  estimatedDelivery: string;
  refillAvailable: boolean;
  refillDays: number;
  cancelAvailable: boolean;
  isPopular: boolean;
}

export const DEFAULT_CATEGORIES: SeedCategoryDef[] = [
  {
    name: "Instagram Growth & Engagement",
    slug: "instagram-growth",
    platform: "Instagram",
    description: "High-retention Instagram followers, Reels views, likes, and Indian targeted engagement.",
    sortOrder: 1,
  },
  {
    name: "YouTube Views & Subscribers",
    slug: "youtube-growth",
    platform: "YouTube",
    description: "Monetization-safe YouTube views, watch hours, Shorts views, and real-look subscribers.",
    sortOrder: 2,
  },
  {
    name: "Facebook Pages & Reels",
    slug: "facebook-growth",
    platform: "Facebook",
    description: "Facebook page followers, post likes, video views, and group engagement.",
    sortOrder: 3,
  },
  {
    name: "Telegram Channels & Groups",
    slug: "telegram-growth",
    platform: "Telegram",
    description: "Instant Telegram channel members, post views, reactions, and crypto/trading community boosts.",
    sortOrder: 4,
  },
  {
    name: "TikTok Viral Reach",
    slug: "tiktok-growth",
    platform: "TikTok",
    description: "Fast TikTok video views, followers, likes, and shares for global creators.",
    sortOrder: 5,
  },
  {
    name: "Twitter / X Authority",
    slug: "twitter-x-growth",
    platform: "Twitter/X",
    description: "X followers, tweet impressions, reposts, likes, and poll votes.",
    sortOrder: 6,
  },
  {
    name: "LinkedIn Professional Network",
    slug: "linkedin-growth",
    platform: "LinkedIn",
    description: "LinkedIn company followers, connection growth, and post reactions.",
    sortOrder: 7,
  },
  {
    name: "Snapchat Spotlight & Score",
    slug: "snapchat-growth",
    platform: "Snapchat",
    description: "Snapchat story views, Spotlight engagement, and profile followers.",
    sortOrder: 8,
  },
  {
    name: "Spotify Artist Plays",
    slug: "spotify-growth",
    platform: "Spotify",
    description: "Spotify track streams, playlist followers, and monthly listener boosts.",
    sortOrder: 9,
  },
  {
    name: "Pinterest Saves & Followers",
    slug: "pinterest-growth",
    platform: "Pinterest",
    description: "Pinterest board followers, pin saves, and monthly viewer growth.",
    sortOrder: 10,
  },
  {
    name: "Other Platforms & Website Traffic",
    slug: "other-platforms",
    platform: "Other",
    description: "Threads, Discord members, WhatsApp channel reactions, and targeted organic web traffic.",
    sortOrder: 11,
  },
];

// Intentionally empty: services are added exclusively by admin / owner request.
export const DEFAULT_SERVICES: SeedServiceDef[] = [];

// Default welcome coupon for new users: 10% off (up to ₹200, min order ₹20),
// one use per user. maxUses 0 = unlimited globally (per-user limit and the
// new-users-only check already restrict eligibility).
export const WELCOME10_COUPON = {
  code: "WELCOME10",
  description: "10% instant discount on your first SMM order (up to ₹200)",
  discountType: "percentage" as const,
  discountValue: 10,
  minOrderAmount: 20,
  maxDiscountAmount: 200,
  maxUses: 0,
  perUserLimit: 1,
  newUsersOnly: true,
  isActive: true,
};

export async function ensureWelcome10Coupon() {
  await connectDB();
  const existing = await Coupon.findOne({ code: WELCOME10_COUPON.code });
  if (!existing) {
    await Coupon.create(WELCOME10_COUPON);
    return;
  }
  // Repair the legacy seeded value: maxUses 1 would let only a single user
  // ever redeem WELCOME10. Only fix that exact legacy default so deliberate
  // admin edits to other fields are preserved.
  if (
    existing.maxUses === 1 &&
    existing.discountType === "percentage" &&
    existing.discountValue === 10
  ) {
    await Coupon.updateOne(
      { _id: existing._id },
      { $set: { maxUses: 0 } }
    );
  }
  // Allow old users (not just first-time users) to redeem WELCOME10 once each.
  if (existing.newUsersOnly === true) {
    await Coupon.updateOne({ _id: existing._id }, { $set: { newUsersOnly: false } });
  }
}

export async function ensureDefaultCatalogAndSettings() {
  await connectDB();

  await AdminSetting.findOneAndUpdate(
    { key: "global" },
    { $setOnInsert: { key: "global", nextServiceId: 101, nextOrderNumber: 100001 } },
    { upsert: true }
  );

  const catMap = new Map<string, string>();
  for (const catDef of DEFAULT_CATEGORIES) {
    const cat = await Category.findOneAndUpdate(
      { slug: catDef.slug },
      { $setOnInsert: catDef },
      { upsert: true, new: true }
    );
    catMap.set(catDef.slug, cat._id.toString());
  }

  for (const svcDef of DEFAULT_SERVICES) {
    const categoryId = catMap.get(svcDef.categorySlug);
    if (!categoryId) continue;
    await Service.findOneAndUpdate(
      { serviceId: svcDef.serviceId },
      {
        $setOnInsert: {
          serviceId: svcDef.serviceId,
          name: svcDef.name,
          description: svcDef.description,
          categoryId,
          platform: svcDef.platform,
          type: svcDef.type,
          minQuantity: svcDef.minQuantity,
          maxQuantity: svcDef.maxQuantity,
          pricePer1000: svcDef.pricePer1000,
          providerRatePer1000: Math.round(svcDef.pricePer1000 * 0.65 * 100) / 100,
          estimatedDelivery: svcDef.estimatedDelivery,
          refillAvailable: svcDef.refillAvailable,
          refillDays: svcDef.refillDays,
          cancelAvailable: svcDef.cancelAvailable,
          status: "active",
          isPopular: svcDef.isPopular,
          sortOrder: svcDef.serviceId,
        },
      },
      { upsert: true }
    );
  }

  await Coupon.findOneAndUpdate(
    { code: "WELCOME10" },
    {
      $set: {
        code: "WELCOME10",
        description: "10% instant discount on your SMM order (up to ₹200)",
        discountType: "percentage",
        discountValue: 10,
        minOrderAmount: 20,
        maxDiscountAmount: 200,
        maxUses: 0,
        perUserLimit: 1,
  newUsersOnly: false,
        isActive: true,
      },
    },
    { upsert: true }
  );
}

export async function seedDatabase() {
  await ensureDefaultCatalogAndSettings();

  const adminEmail = (
    process.env.ADMIN_SEED_EMAIL || "admin@indsmm.local"
  ).toLowerCase();
  const adminPass = process.env.ADMIN_SEED_PASSWORD || "ChangeMeAdmin@123";

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: "Platform Admin",
      email: adminEmail,
      passwordHash: await hashPassword(adminPass),
      role: "admin",
      isVerified: true,
      isBlocked: false,
      referralCode: generateReferralCode("ADMIN"),
    });
    await Wallet.create({
      userId: admin._id,
      balance: 5000,
      currency: "INR",
      totalDeposited: 5000,
    });
  }

  return {
    adminEmail,
    categoriesCount: await Category.countDocuments(),
    servicesCount: await Service.countDocuments(),
  };
}
