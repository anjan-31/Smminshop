import { after } from "next/server";
import { AdminSetting, Category, IProvider, Provider, Service } from "@/models";
import { sha256 } from "./crypto";
import { connectDB, isDatabaseConfigured } from "./db";
import {
  fetchProviderBalance,
  fetchProviderServices,
  RemoteProviderService,
} from "./providerClient";
import {
  decodeHtmlEntities,
  hasExplicitNoRefillInName,
  roundInr,
  SUPPORTED_PLATFORMS,
  SupportedPlatform,
} from "./utils";

export function normalizeProviderText(raw: unknown): string {
  return decodeHtmlEntities(String(raw ?? "").normalize("NFKC"))
    .replace(/https?:\/\/(?:www\.)?smmbin\.com/gi, "https://indsmm.shop")
    .replace(/smm_?bin(?:_smm)?_panel/gi, "indsmm.shop")
    .replace(/\bsmm[\s_-]*bin\b/gi, "INDSMM")
    .replace(/https?:\/\/(?:www\.)?themainsmmprovider\.com/gi, "https://indsmm.shop")
    .replace(/themainsmmprovider/gi, "indsmm.shop")
    .replace(/\btms\b/gi, "IndSmm")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectPlatformFromService(
  category: string,
  name: string
): SupportedPlatform {
  const txt = `${category} ${name}`.toLowerCase();
  if (/\b(instagram|ig|reels|igtv|threads)\b/i.test(txt)) return "Instagram";
  if (/\b(youtube|yt|shorts)\b/i.test(txt)) return "YouTube";
  if (/\b(facebook|fb)\b/i.test(txt)) return "Facebook";
  if (/\b(telegram|tg)\b/i.test(txt)) return "Telegram";
  if (/\b(tiktok|tik\s?tok)\b/i.test(txt)) return "TikTok";
  if (
    /\b(twitter|tweet)\b/i.test(txt) ||
    /\bx\s+(followers|likes|views|repost|retweet|impression)/i.test(txt)
  ) {
    return "Twitter/X";
  }
  if (/\b(linkedin)\b/i.test(txt)) return "LinkedIn";
  if (/\b(snapchat|snap)\b/i.test(txt)) return "Snapchat";
  if (/\b(spotify)\b/i.test(txt)) return "Spotify";
  if (/\b(pinterest)\b/i.test(txt)) return "Pinterest";
  return "Other";
}

export function resolveProviderSyncPlatform(
  targetPlatform: unknown,
  category: string,
  name: string
): SupportedPlatform {
  const forced = String(targetPlatform ?? "").trim();
  if (forced && SUPPORTED_PLATFORMS.includes(forced as SupportedPlatform)) {
    return forced as SupportedPlatform;
  }
  return detectPlatformFromService(category, name);
}

export function mapProviderServiceType(
  rawType: unknown
): "default" | "custom_comments" | "package" | "drip_feed" {
  const t = normalizeProviderText(rawType).toLowerCase();
  if (t.includes("comment")) return "custom_comments";
  if (t.includes("package")) return "package";
  if (t.includes("drip")) return "drip_feed";
  return "default";
}

export function parseRemoteBool(val: unknown): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val === 1;
  const s = String(val ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes";
}

export function resolveProviderRefillFlag(
  rawRefill: unknown,
  serviceName: string
): boolean {
  return parseRemoteBool(rawRefill) && !hasExplicitNoRefillInName(serviceName);
}

export function formatAverageTime(averageTime: unknown): string {
  if (averageTime === undefined || averageTime === null) return "";
  const rawStr = normalizeProviderText(averageTime);
  if (!rawStr) return "";

  const parsedNum = Number(rawStr);
  if (!Number.isFinite(parsedNum)) {
    if (/not enough data|n\/a|none|unknown/i.test(rawStr)) return "";
    return rawStr.slice(0, 120);
  }

  const mins = Math.round(parsedNum);
  if (mins <= 0) return "";

  if (mins < 60) {
    return `${mins} ${mins === 1 ? "minute" : "minutes"}`;
  }
  if (mins < 2880) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    const hrText = `${hrs} ${hrs === 1 ? "hour" : "hours"}`;
    if (remMins === 0) return hrText;
    const minText = `${remMins} ${remMins === 1 ? "minute" : "minutes"}`;
    return `${hrText} and ${minText}`;
  }
  const days = Math.floor(mins / 1440);
  const remHrs = Math.floor((mins % 1440) / 60);
  const dayText = `${days} ${days === 1 ? "day" : "days"}`;
  if (remHrs === 0) return dayText;
  const hrText = `${remHrs} ${remHrs === 1 ? "hour" : "hours"}`;
  return `${dayText} and ${hrText}`;
}

export function formatEstimatedDelivery(averageTime: unknown): string {
  return formatAverageTime(averageTime) || "Instant – 6 Hours";
}

export function computeSellingRate(
  providerRatePer1000: number,
  multiplier = 3
): number {
  const base = Math.max(0.01, Number(providerRatePer1000) || 0);
  const mult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 3;
  return Math.max(0.01, roundInr(base * mult, 2));
}

function buildCategorySlug(platform: SupportedPlatform, catName: string): string {
  const pSlug = platform.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const cSlug = catName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 65);
  const hash = sha256(`${platform}:${catName}`).slice(0, 6);
  return `${pSlug}-${cSlug || "general"}-${hash}`;
}

export interface ProviderSyncResult {
  providerId: string;
  providerName: string;
  multiplier: number;
  totalRemote: number;
  created: number;
  updated: number;
  disabled: number;
  unchanged: number;
}

/**
 * Pulls all active services from an upstream SMM v2 provider and performs an
 * idempotent bulk upsert with the configured price multiplier (e.g. 3x).
 * Additions, rate/name/bound updates, and upstream removals are mirrored cleanly.
 */
export async function syncProviderCatalog(
  provider: IProvider
): Promise<ProviderSyncResult> {
  await connectDB();

  const multiplier =
    Number.isFinite(provider.priceMultiplier) && provider.priceMultiplier > 0
      ? provider.priceMultiplier
      : 3;

  const remoteServices: RemoteProviderService[] =
    await fetchProviderServices(provider);

  // Refresh upstream balance telemetry silently (non-fatal if balance check fails)
  await fetchProviderBalance(provider).catch(() => undefined);

  if (remoteServices.length === 0) {
    await Provider.findByIdAndUpdate(provider._id, {
      lastServiceSyncAt: new Date(),
      lastServiceSyncStatus: "Connected (0 remote services returned; skipped edits)",
      serviceSyncLockedUntil: null,
    });
    return {
      providerId: provider._id.toString(),
      providerName: provider.name,
      multiplier,
      totalRemote: 0,
      created: 0,
      updated: 0,
      disabled: 0,
      unchanged: 0,
    };
  }

  const syncOnlyExisting = Boolean(provider.syncOnlyExisting);

  // 1. Load existing service mappings first to diff precisely and prevent serviceId collisions
  const [existingAll, globalSetting] = await Promise.all([
    Service.find({})
      .select(
        "_id serviceId name description categoryId platform type minQuantity maxQuantity pricePer1000 providerRatePer1000 averageTime estimatedDelivery refillAvailable cancelAvailable status providerId providerServiceId sortOrder"
      )
      .lean(),
    AdminSetting.findOne({ key: "global" }).select("nextServiceId").lean(),
  ]);

  const CURATED_PLATFORMS = new Set<string>([
    "Combo Offer",
    "Best Service",
    "Instagram Comment",
  ]);
  const usedServiceIds = new Set<number>();
  const existingByRemoteId = new Map<string, (typeof existingAll)[number]>();
  const providerIdStr = provider._id.toString();

  let maxSeenId = 100;
  for (const svc of existingAll) {
    usedServiceIds.add(svc.serviceId);
    if (svc.serviceId > maxSeenId) maxSeenId = svc.serviceId;
    const skipAsCuratedOverride =
      CURATED_PLATFORMS.has(svc.platform) &&
      provider.targetPlatform !== svc.platform;
    if (
      svc.providerId?.toString() === providerIdStr &&
      svc.providerServiceId &&
      !skipAsCuratedOverride
    ) {
      existingByRemoteId.set(svc.providerServiceId, svc);
    }
  }

  let fallbackNextId = Math.max(globalSetting?.nextServiceId || 101, maxSeenId + 1);
  const allocateServiceId = (remoteIdRaw: string | number): number => {
    const parsed = Number(remoteIdRaw);
    if (
      Number.isInteger(parsed) &&
      parsed > 0 &&
      !usedServiceIds.has(parsed)
    ) {
      usedServiceIds.add(parsed);
      if (parsed > maxSeenId) maxSeenId = parsed;
      return parsed;
    }
    while (usedServiceIds.has(fallbackNextId)) {
      fallbackNextId += 1;
    }
    usedServiceIds.add(fallbackNextId);
    if (fallbackNextId > maxSeenId) maxSeenId = fallbackNextId;
    return fallbackNextId++;
  };

  // 2. Prepare normalized categories and bulk upsert
  const categorySpecs = new Map<
    string,
    { slug: string; name: string; platform: SupportedPlatform; sortOrder: number }
  >();
  let catOrder = 1;

  for (const r of remoteServices) {
    const remoteId = String(r.service ?? "").trim();
    if (!remoteId) continue;
    if (syncOnlyExisting && !existingByRemoteId.has(remoteId)) continue;

    const cleanName = normalizeProviderText(r.name);
    const rawCat = normalizeProviderText(r.category);
    const platform = resolveProviderSyncPlatform(
      provider.targetPlatform,
      rawCat,
      cleanName
    );
    const catName = (rawCat || `${platform} Services`).slice(0, 100).trim();
    const slug = buildCategorySlug(platform, catName);
    if (!categorySpecs.has(slug)) {
      categorySpecs.set(slug, {
        slug,
        name: catName,
        platform,
        sortOrder: catOrder++,
      });
    }
  }

  if (categorySpecs.size > 0) {
    await Category.bulkWrite(
      Array.from(categorySpecs.values()).map((c) => ({
        updateOne: {
          filter: { slug: c.slug },
          update: {
            $set: { name: c.name, platform: c.platform, isActive: true },
            $setOnInsert: {
              slug: c.slug,
              sortOrder: c.sortOrder,
              description: `${c.platform} services synced from provider API.`,
            },
          },
          upsert: true,
        },
      })),
      { ordered: false }
    );
  }

  const allCategories = await Category.find({
    slug: { $in: Array.from(categorySpecs.keys()) },
  })
    .select("_id slug")
    .lean();
  const slugToCategoryId = new Map(
    allCategories.map((c) => [c.slug, c._id])
  );

  // 3. Build bulk Service operations
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bulkOps: any[] = [];
  const activeRemoteIds = new Set<string>();
  let created = 0;
  let updated = 0;
  let unchanged = 0;
  let sortIdx = 1;

  for (const r of remoteServices) {
    const remoteId = String(r.service ?? "").trim();
    if (!remoteId || activeRemoteIds.has(remoteId)) continue;
    activeRemoteIds.add(remoteId);

    const prev = existingByRemoteId.get(remoteId);
    if (!prev && syncOnlyExisting) continue;

    const normalizedRemoteName = normalizeProviderText(
      r.name || "Direct Service"
    )
      .slice(0, 180)
      .trim();
    const name =
      syncOnlyExisting && prev?.name ? prev.name : normalizedRemoteName;
    const rawCat = normalizeProviderText(r.category);
    const platform = resolveProviderSyncPlatform(
      provider.targetPlatform,
      rawCat,
      normalizedRemoteName
    );
    const catName = (rawCat || `${platform} Services`).slice(0, 100).trim();
    const catSlug = buildCategorySlug(platform, catName);
    const categoryId =
      (syncOnlyExisting && prev?.categoryId) || slugToCategoryId.get(catSlug);
    if (!categoryId) continue;

    const rawDesc = normalizeProviderText(r.description || r.desc || "");
    const description = rawDesc
      ? rawDesc.slice(0, 1500)
      : normalizeProviderText(
          syncOnlyExisting
            ? prev?.description || rawCat
            : rawCat || prev?.description || ""
        ).slice(0, 1500);
    const type = mapProviderServiceType(r.type);

    const minQuantity = Math.max(1, Math.floor(Number(r.min) || 10));
    const maxQuantity = Math.max(
      minQuantity,
      Math.floor(Number(r.max) || minQuantity)
    );
    const baseRate = Math.max(0.01, Number(r.rate) || 0.01);
    const providerRatePer1000 = Math.max(0.0001, Math.round(baseRate * 10000) / 10000);
    const pricePer1000 = computeSellingRate(baseRate, multiplier);
    const averageTime = formatAverageTime(r.average_time);
    const estimatedDelivery = formatEstimatedDelivery(r.average_time);
    const refillAvailable = resolveProviderRefillFlag(r.refill, name);
    const cancelAvailable = parseRemoteBool(r.cancel);
    const sortOrder = sortIdx++;

    if (!prev) {
      const assignedServiceId = allocateServiceId(remoteId);
      created += 1;
      bulkOps.push({
        insertOne: {
          document: {
            serviceId: assignedServiceId,
            name,
            description,
            categoryId,
            platform,
            type,
            minQuantity,
            maxQuantity,
            pricePer1000,
            providerRatePer1000,
            averageTime,
            estimatedDelivery,
            refillAvailable,
            refillDays: refillAvailable ? 30 : 0,
            cancelAvailable,
            status: "active",
            providerId: provider._id,
            providerServiceId: remoteId,
            isPopular: false,
            sortOrder,
          },
        },
      });
    } else {
      const changed =
        prev.name !== name ||
        prev.description !== description ||
        prev.categoryId?.toString() !== categoryId.toString() ||
        prev.platform !== platform ||
        prev.type !== type ||
        prev.minQuantity !== minQuantity ||
        prev.maxQuantity !== maxQuantity ||
        Math.abs(prev.pricePer1000 - pricePer1000) > 0.001 ||
        Math.abs((prev.providerRatePer1000 || 0) - providerRatePer1000) > 0.0001 ||
        (prev.averageTime || "") !== averageTime ||
        prev.estimatedDelivery !== estimatedDelivery ||
        prev.refillAvailable !== refillAvailable ||
        prev.cancelAvailable !== cancelAvailable ||
        prev.status === "disabled" ||
        prev.sortOrder !== sortOrder;

      if (changed) {
        updated += 1;
        bulkOps.push({
          updateOne: {
            filter: { _id: prev._id },
            update: {
              $set: {
                name,
                description,
                categoryId,
                platform,
                type,
                minQuantity,
                maxQuantity,
                pricePer1000,
                providerRatePer1000,
                averageTime,
                estimatedDelivery,
                refillAvailable,
                refillDays: refillAvailable ? 30 : 0,
                cancelAvailable,
                status: prev.status === "paused" ? "paused" : "active",
                sortOrder,
              },
            },
          },
        });
      } else {
        unchanged += 1;
      }
    }
  }

  // 4. Disable any previously synced services no longer returned by upstream API
  let disabled = 0;
  for (const [remoteId, prev] of existingByRemoteId.entries()) {
    if (!activeRemoteIds.has(remoteId) && prev.status !== "disabled") {
      disabled += 1;
      bulkOps.push({
        updateOne: {
          filter: { _id: prev._id },
          update: { $set: { status: "disabled" } },
        },
      });
    }
  }

  if (bulkOps.length > 0) {
    await Service.bulkWrite(bulkOps, { ordered: false });
  }

  await AdminSetting.findOneAndUpdate(
    { key: "global" },
    { $max: { nextServiceId: maxSeenId + 1 } },
    { upsert: true }
  );

  const summaryText = `Synced ${activeRemoteIds.size} services at ${multiplier}x (+${created} added, ${updated} updated, ${disabled} paused/disabled)`;
  await Provider.findByIdAndUpdate(provider._id, {
    lastServiceSyncAt: new Date(),
    lastServiceSyncStatus: summaryText,
    syncedServicesCount: activeRemoteIds.size,
    serviceSyncLockedUntil: null,
  });

  return {
    providerId: providerIdStr,
    providerName: provider.name,
    multiplier,
    totalRemote: activeRemoteIds.size,
    created,
    updated,
    disabled,
    unchanged,
  };
}

/**
 * Checks all active providers with autoSyncServices enabled and syncs any whose
 * last sync is older than syncIntervalMinutes (default 60 minutes). Uses an atomic
 * MongoDB lease lock so parallel serverless requests do not duplicate work.
 */
export async function syncDueProvidersIfNeeded(): Promise<ProviderSyncResult[]> {
  if (!isDatabaseConfigured()) return [];
  await connectDB();

  const now = new Date();
  const candidates = await Provider.find({
    isActive: true,
    autoSyncServices: true,
    $or: [
      { serviceSyncLockedUntil: null },
      { serviceSyncLockedUntil: { $lt: now } },
    ],
  })
    .select("_id syncIntervalMinutes lastServiceSyncAt")
    .lean();

  const results: ProviderSyncResult[] = [];
  for (const cand of candidates) {
    const intervalMs = Math.max(5, cand.syncIntervalMinutes || 60) * 60_000;
    const isDue =
      !cand.lastServiceSyncAt ||
      now.getTime() - new Date(cand.lastServiceSyncAt).getTime() >= intervalMs;

    if (!isDue) continue;

    // Acquire atomic 2-minute distributed lock for this provider
    const cutoff = new Date(now.getTime() - intervalMs);
    const lockUntil = new Date(now.getTime() + 120_000);
    const lockedProvider = await Provider.findOneAndUpdate(
      {
        _id: cand._id,
        isActive: true,
        autoSyncServices: true,
        $or: [
          { serviceSyncLockedUntil: null },
          { serviceSyncLockedUntil: { $lt: now } },
        ],
        $and: [
          {
            $or: [
              { lastServiceSyncAt: null },
              { lastServiceSyncAt: { $lte: cutoff } },
            ],
          },
        ],
      },
      { $set: { serviceSyncLockedUntil: lockUntil } },
      { new: true }
    );

    if (!lockedProvider) continue;

    try {
      const res = await syncProviderCatalog(lockedProvider);
      results.push(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Service sync failed";
      await Provider.findByIdAndUpdate(lockedProvider._id, {
        serviceSyncLockedUntil: null,
        lastServiceSyncStatus: `Error: ${msg.slice(0, 140)}`,
      }).catch(() => undefined);
    }
  }

  return results;
}

/**
 * Triggers a non-blocking due-provider check via Next.js `after()` so visitor
 * requests return immediately while stale 60-minute catalogs refresh safely.
 */
export function scheduleDueProviderSyncInBackground() {
  try {
    after(async () => {
      await syncDueProvidersIfNeeded().catch((err) => {
        console.error("[ProviderServiceAutoSync]", err);
      });
    });
  } catch {
    // Ignore when called outside Next.js request context
  }
}
