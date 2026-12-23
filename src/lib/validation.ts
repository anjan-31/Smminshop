import { z } from "zod";
import { SUPPORTED_PLATFORMS } from "./utils";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  phone: z
    .string()
    .trim()
    .min(10, "Enter a valid 10-digit mobile number")
    .max(20),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  referralCode: z.string().trim().max(24).optional().default(""),
});

export const verifyRegistrationOtpSchema = z.object({
  phone: z.string().trim().min(10).max(20),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit OTP sent to your mobile number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

const singleOrderLinkSchema = z
  .string()
  .trim()
  .min(3, "Please enter a valid target social link or username")
  .max(500);

const orderCommentsSchema = z
  .union([
    z.string().max(100000),
    z.array(z.string().max(500)).max(10000),
  ])
  .optional();

export const createOrderSchema = z
  .object({
    serviceId: z.string().trim().min(1, "Please select a service"),
    link: singleOrderLinkSchema.optional(),
    links: z
      .array(singleOrderLinkSchema)
      .min(1, "Please enter at least one target social link")
      .max(25, "You can place up to 25 links per batch order")
      .optional(),
    quantity: z.coerce.number().int().positive("Quantity must be positive"),
    comments: orderCommentsSchema,
    couponCode: z.string().trim().max(40).optional().default(""),
  })
  .refine(
    (data) => Boolean(data.link) || Boolean(data.links && data.links.length > 0),
    {
      message: "Please enter a valid target social link or username",
      path: ["link"],
    }
  );

export function normalizeCustomComments(raw?: string | string[]): string[] {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : raw.split(/\r?\n/);
  return items
    .flatMap((entry) => entry.split(/\r?\n/))
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function extractOrderLinks(input: {
  link?: string;
  links?: string[];
}): string[] {
  if (input.links && input.links.length > 0) {
    return input.links.map((item) => item.trim()).filter((item) => item.length > 0);
  }
  return input.link ? [input.link.trim()] : [];
}

export const createDepositSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  paymentMethod: z.enum(["upi", "gpay", "phonepe", "paytm", "qr", "razorpay"]),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

export const createTicketSchema = z.object({
  subject: z.string().trim().min(4, "Subject is too short").max(150),
  category: z.enum(["order", "payment", "api", "service", "account", "other"]),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  relatedOrderId: z.string().trim().max(50).optional().default(""),
  message: z.string().trim().min(5, "Please describe your issue").max(3000),
});

export const ticketReplySchema = z.object({
  message: z.string().trim().min(2, "Reply cannot be empty").max(3000),
  status: z.enum(["open", "answered", "customer_reply", "closed"]).optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  platform: z.enum(SUPPORTED_PLATFORMS),
  description: z.string().trim().max(400).optional().default(""),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const serviceSchema = z.object({
  serviceId: z.coerce.number().int().positive().optional(),
  name: z.string().trim().min(3).max(180),
  description: z.string().trim().max(1500).optional().default(""),
  categoryId: z.string().trim().min(1),
  platform: z.enum(SUPPORTED_PLATFORMS),
  type: z.enum(["default", "custom_comments", "package", "drip_feed"]).default("default"),
  minQuantity: z.coerce.number().int().min(1),
  maxQuantity: z.coerce.number().int().min(1),
  pricePer1000: z.coerce.number().positive(),
  providerRatePer1000: z.coerce.number().min(0).optional().default(0),
  estimatedDelivery: z.string().trim().max(120).optional().default("0–1 Hour"),
  refillAvailable: z.boolean().default(false),
  refillDays: z.coerce.number().int().min(0).max(365).default(30),
  cancelAvailable: z.boolean().default(false),
  status: z.enum(["active", "paused", "disabled"]).default("active"),
  providerId: z.string().trim().optional().nullable(),
  providerServiceId: z.string().trim().max(80).optional().default(""),
  comboItems: z
    .array(
      z.object({
        providerId: z.string().trim().optional().nullable(),
        providerServiceId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1),
        label: z.string().trim().optional().default(""),
      })
    )
    .optional()
    .default([]),
  isPopular: z.boolean().default(false),
  sortOrder: z.coerce.number().int().default(0),
});

export const providerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  apiUrl: z.string().trim().url("Provider API URL must be a valid URL"),
  apiKey: z.string().trim().max(500).optional().default(""),
  currency: z.string().trim().min(3).max(10).default("INR"),
  isActive: z.boolean().default(true),
  autoSyncServices: z.boolean().optional().default(false),
  priceMultiplier: z.coerce.number().min(0.1).max(100).optional().default(3),
  syncIntervalMinutes: z.coerce.number().int().min(5).max(1440).optional().default(60),
  targetPlatform: z.string().trim().max(60).optional().default(""),
  syncOnlyExisting: z.boolean().optional().default(false),
  notes: z.string().trim().max(500).optional().default(""),
});

export const couponSchema = z.object({
  code: z.string().trim().min(2).max(40).toUpperCase(),
  description: z.string().trim().max(250).optional().default(""),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().min(0).default(0),
  maxDiscountAmount: z.coerce.number().min(0).default(0),
  maxUses: z.coerce.number().int().min(0).default(0),
  perUserLimit: z.coerce.number().int().min(1).default(1),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const adminWalletAdjustSchema = z.object({
  action: z.enum(["credit", "debit"]),
  amount: z.coerce.number().positive("Amount must be positive"),
  reason: z.string().trim().min(3, "Audit reason is required").max(300),
});

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  phone: z.string().trim().max(20).optional().default(""),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  role: z.enum(["user", "admin"]).default("user"),
  initialBalance: z.coerce.number().min(0).max(1000000).optional().default(0),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(3000),
});

export const smartComboAnalyzeItemSchema = z.object({
  link: singleOrderLinkSchema,
  manualAvgViews: z.coerce.number().int().min(0).max(100000000).optional(),
  manualAvgLikes: z.coerce.number().int().min(0).max(50000000).optional(),
  manualCurrentViews: z.coerce.number().int().min(0).max(100000000).optional(),
  manualCurrentLikes: z.coerce.number().int().min(0).max(50000000).optional(),
});

export const smartComboAnalyzeSchema = z
  .object({
    link: singleOrderLinkSchema.optional(),
    manualAvgViews: z.coerce.number().int().min(0).max(100000000).optional(),
    manualAvgLikes: z.coerce.number().int().min(0).max(50000000).optional(),
    manualCurrentViews: z.coerce.number().int().min(0).max(100000000).optional(),
    manualCurrentLikes: z.coerce.number().int().min(0).max(50000000).optional(),
    items: z
      .array(smartComboAnalyzeItemSchema)
      .min(1, "Enter at least one Instagram link")
      .max(25, "Maximum 25 links allowed per analysis")
      .optional(),
  })
  .refine(
    (data) => Boolean(data.link) || Boolean(data.items && data.items.length > 0),
    {
      message: "Please provide at least one Instagram link.",
      path: ["link"],
    }
  );

export const smartComboOrderItemSchema = z.object({
  link: singleOrderLinkSchema,
  viewsQuantity: z.coerce.number().int().min(1, "Views quantity must be positive"),
  likesQuantity: z.coerce.number().int().min(1, "Likes quantity must be positive"),
});

export const smartComboOrderSchema = z
  .object({
    items: z
      .array(smartComboOrderItemSchema)
      .min(1, "Enter at least one Instagram post or Reel link")
      .max(25, "Maximum 25 links allowed per batch")
      .optional(),
    link: singleOrderLinkSchema.optional(),
    links: z
      .array(singleOrderLinkSchema)
      .min(1, "Enter at least one Instagram post or Reel link")
      .max(25, "Maximum 25 links allowed per batch")
      .optional(),
    viewsQuantity: z.coerce
      .number()
      .int()
      .min(1, "Views quantity must be positive")
      .optional(),
    likesQuantity: z.coerce
      .number()
      .int()
      .min(1, "Likes quantity must be positive")
      .optional(),
  })
  .refine(
    (data) =>
      Boolean(data.items && data.items.length > 0) ||
      ((Boolean(data.link) || Boolean(data.links && data.links.length > 0)) &&
        Number.isFinite(data.viewsQuantity) &&
        Number.isFinite(data.likesQuantity)),
    {
      message:
        "Provide per-link items or link(s) with valid Views and Likes quantities.",
      path: ["items"],
    }
  );

export function extractSmartComboAnalyzeItems(
  input: z.infer<typeof smartComboAnalyzeSchema>
): Array<{
  link: string;
  manualAvgViews?: number;
  manualAvgLikes?: number;
  manualCurrentViews?: number;
  manualCurrentLikes?: number;
}> {
  if (input.items && input.items.length > 0) {
    return input.items;
  }
  return input.link
    ? [
        {
          link: input.link,
          manualAvgViews: input.manualAvgViews,
          manualAvgLikes: input.manualAvgLikes,
          manualCurrentViews: input.manualCurrentViews,
          manualCurrentLikes: input.manualCurrentLikes,
        },
      ]
    : [];
}

export function extractSmartComboOrderItems(
  input: z.infer<typeof smartComboOrderSchema>
): Array<{ link: string; viewsQuantity: number; likesQuantity: number }> {
  if (input.items && input.items.length > 0) {
    return input.items;
  }
  const links = extractOrderLinks({ link: input.link, links: input.links });
  const viewsQty = Number(input.viewsQuantity || 0);
  const likesQty = Number(input.likesQuantity || 0);
  return links.map((link) => ({
    link,
    viewsQuantity: viewsQty,
    likesQuantity: likesQty,
  }));
}

export const adminSmartComboConfigSchema = z.object({
  smartComboEnabled: z.boolean().optional(),
  smartComboSourceServiceId: z.coerce.number().int().min(1).optional(),
  smartComboViewsServiceId: z.coerce.number().int().min(1).optional(),
  smartComboLikesServiceId: z.coerce.number().int().min(1).optional(),
  smartComboViewsBoostPercent: z.coerce.number().min(0).max(500).optional(),
  smartComboLikesBoostPercent: z.coerce.number().min(0).max(500).optional(),
  smartComboLikesToViewsRatioPercent: z.coerce.number().min(1).max(100).optional(),
  smartComboApiProvider: z
    .enum(["auto", "rapidapi_ig_scraper", "apify", "meta_business_discovery", "manual"])
    .optional(),
  smartComboRapidApiHost: z.string().trim().max(150).optional(),
  smartComboApifyActorId: z.string().trim().max(150).optional(),
  smartComboApiKey: z.string().trim().max(500).optional(),
  smartComboLegs: z
    .array(
      z.object({
        label: z.string().trim().max(100).optional(),
        serviceId: z.coerce.number().int().min(1).optional(),
        type: z
          .enum(["views", "likes", "followers", "comments", "other"])
          .default("other"),
      })
    )
    .optional(),
});
