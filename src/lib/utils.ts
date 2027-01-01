import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function roundInr(amount: number, decimals = 4): number {
  const factor = 10 ** decimals;
  return Math.round((amount + Number.EPSILON) * factor) / factor;
}

export function formatInr(amount: number, decimals = 2): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: Math.max(decimals, 2),
  }).format(safe);
}

export function formatNumber(num: number): string {
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat("en-IN").format(safe);
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidObjectId(id: string): boolean {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

export function sanitizeLink(raw: string): string {
  return raw.trim().slice(0, 500);
}

export function calculateOrderPrice(
  quantity: number,
  pricePer1000: number,
  discountType?: "percentage" | "fixed",
  discountValue?: number,
  maxDiscountAmount?: number
): { subtotal: number; discount: number; total: number } {
  const subtotal = roundInr((quantity / 1000) * pricePer1000, 2);
  let discount = 0;

  if (discountType && discountValue && discountValue > 0) {
    if (discountType === "percentage") {
      discount = roundInr((subtotal * Math.min(discountValue, 100)) / 100, 2);
      if (maxDiscountAmount && maxDiscountAmount > 0) {
        discount = Math.min(discount, maxDiscountAmount);
      }
    } else {
      discount = roundInr(discountValue, 2);
    }
    discount = Math.min(discount, subtotal);
  }

  const total = roundInr(Math.max(0, subtotal - discount), 2);
  return { subtotal, discount, total };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return headers.get("x-real-ip") || "unknown";
}

export const SUPPORTED_PLATFORMS = [
  "Instagram",
  "YouTube",
  "Facebook",
  "Telegram",
  "TikTok",
  "Twitter/X",
  "LinkedIn",
  "Snapchat",
  "Spotify",
  "Pinterest",
  "Combo Offer",
  "Best Service",
  "Instagram Comment",
  "Other",
] as const;

export type SupportedPlatform = (typeof SUPPORTED_PLATFORMS)[number];

export function isServiceIdHidden(platform?: string): boolean {
  void platform;
  return true;
}

export type ServerKey = "server1" | "server2" | "server3" | "direct";

export function getServerKeyFromProviderUrl(apiUrl?: string): ServerKey {
  const url = String(apiUrl || "").toLowerCase();
  if (url.includes("themainsmmprovider")) return "server1";
  if (url.includes("smmbin")) return "server2";
  if (url.includes("smmdip")) return "server3";
  return "direct";
}

export function decodeHtmlEntities(raw: unknown): string {
  let text = String(raw ?? "");
  for (let pass = 0; pass < 3 && text.includes("&"); pass++) {
    const next = text
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#0*39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&nbsp;/gi, " ")
      .replace(/&#(\d+);/g, (_, dec) => {
        const cp = Number(dec);
        return Number.isInteger(cp) && cp > 0 && cp <= 0x10ffff
          ? String.fromCodePoint(cp)
          : "";
      })
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
        const cp = Number.parseInt(hex, 16);
        return Number.isInteger(cp) && cp > 0 && cp <= 0x10ffff
          ? String.fromCodePoint(cp)
          : "";
      });
    if (next === text) break;
    text = next;
  }
  return text;
}

export function isFixedPackageService(svc: {
  minQuantity: number;
  maxQuantity: number;
}): boolean {
  return svc.minQuantity === 1 && svc.maxQuantity === 1;
}

export function getServiceDisplayRate(svc: {
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
}): {
  price: number;
  unitLabel: string;
  shortLabel: string;
  isFixedPackage: boolean;
} {
  if (isFixedPackageService(svc)) {
    return {
      price: roundInr(svc.pricePer1000 / 1000, 2),
      unitLabel: "/ package",
      shortLabel: "only",
      isFixedPackage: true,
    };
  }
  return {
    price: svc.pricePer1000,
    unitLabel: "/ 1,000",
    shortLabel: "/1k",
    isFixedPackage: false,
  };
}

export function hasExplicitNoRefillInName(name?: string): boolean {
  const s = String(name ?? "");
  if (!s) return false;
  const saysNoRefill =
    /(?:\bno[\s~_-]*refill\b|\bno[\s~_-]*guarantee\b|\bno[\s~_-]*warranty\b|⚠️\s*nr\b|\[\s*nr\s*\])/i.test(
      s
    );
  if (!saysNoRefill) return false;
  const alsoPromisesRefill =
    /\b(?:\d+\s*days?\s*refill|lifetime\s*refill)\b/i.test(s);
  return !alsoPromisesRefill;
}

export function isServiceRefillEnabled(svc: {
  refillAvailable?: boolean;
  name?: string;
}): boolean {
  return Boolean(svc.refillAvailable) && !hasExplicitNoRefillInName(svc.name);
}
