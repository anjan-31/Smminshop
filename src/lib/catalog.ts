import { connectDB, cacheGet, cacheSet, isDatabaseConfigured } from "./db";
import { scheduleDueProviderSyncInBackground } from "./providerServiceSync";
import {
  decodeHtmlEntities,
  isServiceRefillEnabled,
  SupportedPlatform,
} from "./utils";
import { Order, Service } from "@/models";

const JUNK_SERVICE_NAME_RE =
  /^(?:test\b|free\s*\|)|only\s+at\s+(?:indsmm|smmbin)/i;

const HOMEPAGE_DISQUALIFIED_NAME_RE =
  /^(?:test\b|free\s*\|)|only\s+at\s+(?:indsmm|smmbin)|\bbot\b|no[\s~_-]*guarantee|no[\s~_-]*warranty|santa\s*claus|jack[\s-]*o[\s'-]*lantern|comment\s*reply|\breaction|\b(?:100%\s*drop|can\s*be\s*drop\s*100%)\b/i;

const SERVICE_PUBLIC_SELECT =
  "serviceId name description categoryId platform type minQuantity maxQuantity pricePer1000 averageTime estimatedDelivery refillAvailable refillDays cancelAvailable status isPopular sortOrder";

export function isHomepageQualityService(svc: {
  name?: string;
  status?: string;
  pricePer1000?: number;
  refillAvailable?: boolean;
}): boolean {
  if (svc.status !== "active") return false;
  const name = decodeHtmlEntities(svc.name || "").trim();
  if (!name) return false;
  if (HOMEPAGE_DISQUALIFIED_NAME_RE.test(name)) return false;
  if (Number(svc.pricePer1000) <= 0) return false;
  return true;
}

export interface PublicServiceDTO {
  _id: string;
  serviceId: number;
  name: string;
  description: string;
  platform: string;
  type?: string;
  categoryId?: { _id: string; name: string; slug: string; platform: string } | null;
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
  averageTime?: string;
  estimatedDelivery: string;
  refillAvailable: boolean;
  refillDays: number;
  cancelAvailable: boolean;
  status: string;
  isPopular: boolean;
}

export async function getPublicCatalog(platformFilter?: string): Promise<{
  services: PublicServiceDTO[];
  isDemoFallback: boolean;
}> {
  if (isDatabaseConfigured()) {
    try {
      await connectDB();
      scheduleDueProviderSyncInBackground();
      const query: Record<string, unknown> = { status: { $ne: "disabled" } };
      if (platformFilter && platformFilter !== "All") {
        query.platform = platformFilter;
      }

      const docs = await Service.find(query)
        .select(
          "serviceId name description categoryId platform type minQuantity maxQuantity pricePer1000 averageTime estimatedDelivery refillAvailable refillDays cancelAvailable status isPopular sortOrder"
        )
        .populate("categoryId", "name slug platform")
        .sort({ name: 1 })
        .lean();

      return {
        isDemoFallback: false,
        services: docs.map((s) => mapServiceDoc(s)),
      };
    } catch {
      // Fallback below
    }
  }

  return {
    services: [],
    isDemoFallback: false,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapServiceDoc(s: any): PublicServiceDTO {
  const cat = s.categoryId as unknown as {
    _id?: { toString(): string };
    name?: string;
    slug?: string;
    platform?: string;
  } | null;
  const cleanName = decodeHtmlEntities(s.name || "");
  const cleanDescription = decodeHtmlEntities(s.description || "");
  return {
    _id: s._id.toString(),
    serviceId: s.serviceId,
    name: cleanName,
    description: cleanDescription,
    platform: s.platform,
    type: s.type || "default",
    categoryId: cat
      ? {
          _id: cat._id?.toString() || "",
          name: decodeHtmlEntities(cat.name || s.platform),
          slug: cat.slug || "",
          platform: cat.platform || s.platform,
        }
      : null,
    minQuantity: s.minQuantity,
    maxQuantity: s.maxQuantity,
    pricePer1000: s.pricePer1000,
    averageTime: s.averageTime || "",
    estimatedDelivery: s.estimatedDelivery,
    refillAvailable: isServiceRefillEnabled({
      refillAvailable: s.refillAvailable,
      name: cleanName,
    }),
    refillDays: s.refillDays,
    cancelAvailable: s.cancelAvailable,
    status: s.status,
    isPopular: Boolean(s.isPopular),
  };
}

export async function getHomepageCatalogSnapshot(): Promise<{
  totalCount: number;
  minRate: number | null;
  featuredServices: PublicServiceDTO[];
}> {
  if (!isDatabaseConfigured()) {
    return { totalCount: 0, minRate: null, featuredServices: [] };
  }

  const cachedSnapshot = cacheGet<{
    totalCount: number;
    minRate: number | null;
    featuredServices: PublicServiceDTO[];
  }>("homepage:catalog:snapshot");
  if (cachedSnapshot) return cachedSnapshot;

  try {
    await connectDB();
    scheduleDueProviderSyncInBackground();
    const activeMatch = { status: "active" as const };
    const realPer1kMatch = {
      ...activeMatch,
      name: { $not: JUNK_SERVICE_NAME_RE },
      $expr: {
        $not: {
          $and: [{ $eq: ["$minQuantity", 1] }, { $eq: ["$maxQuantity", 1] }],
        },
      },
    };

    const [totalCount, paidMinAgg, fallbackMinAgg, explicitPopular, topOrderedRows] =
      await Promise.all([
        Service.countDocuments(activeMatch),
        Service.aggregate<{ minRate: number }>([
          { $match: realPer1kMatch },
          { $group: { _id: null, minRate: { $min: "$pricePer1000" } } },
        ]),
        Service.aggregate<{ minRate: number }>([
          { $match: activeMatch },
          { $group: { _id: null, minRate: { $min: "$pricePer1000" } } },
        ]),
        Service.find({ ...activeMatch, isPopular: true })
          .select(SERVICE_PUBLIC_SELECT)
          .sort({ sortOrder: 1, serviceId: 1 })
          .limit(6)
          .lean(),
        Order.aggregate<{ _id: number; orderCount: number }>([
          { $match: { status: { $nin: ["Cancelled", "Refunded"] } } },
          { $group: { _id: "$publicServiceId", orderCount: { $sum: 1 } } },
          { $sort: { orderCount: -1 } },
          { $limit: 30 },
        ]),
      ]);

    const featured = explicitPopular.filter((doc) =>
      isHomepageQualityService(doc)
    );
    const existingIds = new Set(featured.map((d) => d.serviceId));
    const coveredPlatforms = new Set(featured.map((d) => d.platform));

    // 2. Fill from real top-ordered services across distinct platforms first
    let orderedCandidates: typeof featured = [];
    if (featured.length < 6 && topOrderedRows.length > 0) {
      const orderedIds = topOrderedRows.map((r) => r._id);
      const orderedDocs = await Service.find({
        ...activeMatch,
        serviceId: { $in: orderedIds },
      })
        .select(SERVICE_PUBLIC_SELECT)
        .lean();

      const byServiceId = new Map(orderedDocs.map((d) => [d.serviceId, d]));
      orderedCandidates = orderedIds
        .map((id) => byServiceId.get(id))
        .filter((d): d is NonNullable<typeof d> =>
          Boolean(d && isHomepageQualityService(d))
        );

      for (const doc of orderedCandidates) {
        if (featured.length >= 6) break;
        if (existingIds.has(doc.serviceId)) continue;
        if (coveredPlatforms.has(doc.platform)) continue;
        featured.push(doc);
        existingIds.add(doc.serviceId);
        coveredPlatforms.add(doc.platform);
      }
    }

    // 3. Fill remaining slots with clean, refill-verified flagship services from core platforms
    if (featured.length < 6 && totalCount > 0) {
      const topPlatforms: SupportedPlatform[] = [
        "Instagram",
        "YouTube",
        "Telegram",
        "Facebook",
        "Instagram Comment",
        "Twitter/X",
      ];
      const missingPlatforms = topPlatforms.filter(
        (plat) => !coveredPlatforms.has(plat)
      );

      const perPlatform = await Promise.all(
        missingPlatforms.map(async (plat) => {
          const baseFilter = {
            ...activeMatch,
            platform: plat,
            serviceId: { $nin: Array.from(existingIds) },
            name: { $not: HOMEPAGE_DISQUALIFIED_NAME_RE },
            minQuantity: { $lte: 1000 },
            $expr: {
              $not: {
                $and: [{ $eq: ["$minQuantity", 1] }, { $eq: ["$maxQuantity", 1] }],
              },
            },
          };

          const preferred = await Service.find({
            ...baseFilter,
            refillAvailable: true,
            pricePer1000: { $gte: 1 },
          })
            .select(SERVICE_PUBLIC_SELECT)
            .sort({ pricePer1000: 1, sortOrder: 1 })
            .limit(10)
            .lean();

          const cleanPreferred = preferred.find(
            (doc) =>
              isHomepageQualityService(doc) &&
              isServiceRefillEnabled({
                refillAvailable: doc.refillAvailable,
                name: decodeHtmlEntities(doc.name),
              })
          );
          if (cleanPreferred) return cleanPreferred;

          const fallbackDocs = await Service.find({
            ...activeMatch,
            platform: plat,
            serviceId: { $nin: Array.from(existingIds) },
            name: { $not: JUNK_SERVICE_NAME_RE },
            pricePer1000: { $gte: 0.1 },
          })
            .select(SERVICE_PUBLIC_SELECT)
            .sort({ refillAvailable: -1, pricePer1000: 1, sortOrder: 1 })
            .limit(15)
            .lean();

          return fallbackDocs.find((doc) => isHomepageQualityService(doc)) ?? null;
        })
      );

      for (const doc of perPlatform) {
        if (doc && !existingIds.has(doc.serviceId) && featured.length < 6) {
          featured.push(doc);
          existingIds.add(doc.serviceId);
          coveredPlatforms.add(doc.platform);
        }
      }
    }

    // 4. If still under 6, use additional real top-ordered services, then clean active services
    if (featured.length < 6) {
      for (const doc of orderedCandidates) {
        if (featured.length >= 6) break;
        if (existingIds.has(doc.serviceId)) continue;
        featured.push(doc);
        existingIds.add(doc.serviceId);
      }
    }

    if (featured.length < 6) {
      const fill = await Service.find({
        ...activeMatch,
        serviceId: { $nin: Array.from(existingIds) },
        name: { $not: JUNK_SERVICE_NAME_RE },
      })
        .select(SERVICE_PUBLIC_SELECT)
        .sort({ sortOrder: 1, serviceId: 1 })
        .limit(20)
        .lean();

      for (const doc of fill) {
        if (featured.length >= 6) break;
        if (!isHomepageQualityService(doc)) continue;
        featured.push(doc);
        existingIds.add(doc.serviceId);
      }
    }

    const result = {
      totalCount,
      minRate: paidMinAgg[0]?.minRate ?? fallbackMinAgg[0]?.minRate ?? null,
      featuredServices: featured.slice(0, 6).map((s) => mapServiceDoc(s)),
    };
    cacheSet("homepage:catalog:snapshot", result, 60_000);
    return result;
  } catch {
    return { totalCount: 0, minRate: null, featuredServices: [] };
  }
}

export async function getPlatformCatalogSnapshot(
  platform: string,
  nameRegex?: RegExp
): Promise<{
  totalCount: number;
  minRate: number | null;
  topServices: PublicServiceDTO[];
}> {
  if (!isDatabaseConfigured()) {
    return { totalCount: 0, minRate: null, topServices: [] };
  }

  try {
    await connectDB();
    scheduleDueProviderSyncInBackground();
    const query: Record<string, unknown> = {
      status: "active",
      platform,
      ...(nameRegex ? { name: nameRegex } : {}),
    };
    const rateQuery: Record<string, unknown> = {
      ...query,
      $and: [
        { name: { $not: JUNK_SERVICE_NAME_RE } },
        ...(nameRegex ? [{ name: nameRegex }] : []),
      ],
      $expr: {
        $not: {
          $and: [{ $eq: ["$minQuantity", 1] }, { $eq: ["$maxQuantity", 1] }],
        },
      },
    };

    const [totalCount, minAgg, topDocs] = await Promise.all([
      Service.countDocuments(query),
      Service.aggregate<{ minRate: number }>([
        { $match: rateQuery },
        { $group: { _id: null, minRate: { $min: "$pricePer1000" } } },
      ]),
      Service.find({
        ...query,
        $and: [
          { name: { $not: JUNK_SERVICE_NAME_RE } },
          ...(nameRegex ? [{ name: nameRegex }] : []),
        ],
      })
        .select(SERVICE_PUBLIC_SELECT)
        .populate("categoryId", "name slug platform")
        .sort({ refillAvailable: -1, pricePer1000: 1, sortOrder: 1 })
        .limit(8)
        .lean(),
    ]);

    return {
      totalCount,
      minRate: minAgg[0]?.minRate ?? null,
      topServices: topDocs.map((s) => mapServiceDoc(s)),
    };
  } catch {
    return { totalCount: 0, minRate: null, topServices: [] };
  }
}
