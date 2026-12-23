import { NextRequest, NextResponse } from "next/server";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { DEFAULT_CATEGORIES, DEFAULT_SERVICES } from "@/lib/seedData";
import {
  decodeHtmlEntities,
  escapeRegex,
  getServerKeyFromProviderUrl,
  isServiceRefillEnabled,
  SUPPORTED_PLATFORMS,
} from "@/lib/utils";
import { scheduleDueProviderSyncInBackground } from "@/lib/providerServiceSync";
import { Category, Provider, Service } from "@/models";

export async function GET(req: NextRequest) {
  const search = req.nextUrl.searchParams.get("q")?.trim() || "";
  const platform = req.nextUrl.searchParams.get("platform")?.trim() || "";
  const refillOnly = req.nextUrl.searchParams.get("refill") === "true";
  const statusFilter = req.nextUrl.searchParams.get("status")?.trim() || "";
  const popularOnly = req.nextUrl.searchParams.get("popular") === "true";

  // Clear Demo Fallback ONLY when explicitly in DEMO_MODE or DB URI isn't configured yet
  if (!isDatabaseConfigured()) {
    const isDemo = process.env.DEMO_MODE === "true";
    const categories = DEFAULT_CATEGORIES.map((c, idx) => ({
      _id: `demo-cat-${idx}`,
      ...c,
      isActive: true,
    }));

    let services = DEFAULT_SERVICES.map((s) => ({
      _id: `demo-svc-${s.serviceId}`,
      serviceId: s.serviceId,
      name: s.name,
      description: s.description,
      categoryId: {
        _id: `demo-cat-${DEFAULT_CATEGORIES.findIndex((c) => c.slug === s.categorySlug)}`,
        name:
          DEFAULT_CATEGORIES.find((c) => c.slug === s.categorySlug)?.name ||
          s.platform,
        slug: s.categorySlug,
        platform: s.platform,
      },
      platform: s.platform,
      type: s.type,
      minQuantity: s.minQuantity,
      maxQuantity: s.maxQuantity,
      pricePer1000: s.pricePer1000,
      averageTime: "",
      estimatedDelivery: s.estimatedDelivery,
      server: "direct" as const,
      refillAvailable: s.refillAvailable,
      refillDays: s.refillDays,
      cancelAvailable: s.cancelAvailable,
      status: "active" as const,
      isPopular: s.isPopular,
    }));

    if (platform && platform !== "All") {
      services = services.filter((s) => s.platform === platform);
    }
    if (refillOnly) {
      services = services.filter((s) => s.refillAvailable);
    }
    if (popularOnly) {
      services = services.filter((s) => s.isPopular);
    }
    if (search) {
      const q = search.toLowerCase();
      const num = Number(search);
      services = services.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          (Number.isFinite(num) && s.serviceId === num)
      );
    }

    return NextResponse.json({
      isDemoFallback: false,
      demoMode: isDemo,
      platforms: SUPPORTED_PLATFORMS,
      categories,
      services,
    });
  }

  try {
    await connectDB();
    scheduleDueProviderSyncInBackground();

    const catQuery: Record<string, unknown> = { isActive: true };
    if (platform && platform !== "All") {
      catQuery.platform = platform;
    }

    const svcQuery: Record<string, unknown> = {};
    if (statusFilter && ["active", "paused", "disabled"].includes(statusFilter)) {
      svcQuery.status = statusFilter;
    } else {
      svcQuery.status = { $ne: "disabled" };
    }
    if (platform && platform !== "All") {
      svcQuery.platform = platform;
    }
    if (refillOnly) {
      svcQuery.refillAvailable = true;
    }
    if (popularOnly) {
      svcQuery.isPopular = true;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      const orConditions: Record<string, unknown>[] = [{ name: rx }, { description: rx }];
      const num = Number(search);
      if (Number.isFinite(num)) {
        orConditions.push({ serviceId: num });
        orConditions.push({ providerServiceId: search.trim() });
      }
      svcQuery.$or = orConditions;
    }

    const [categories, services, providers] = await Promise.all([
      Category.find(catQuery).sort({ sortOrder: 1, name: 1 }).lean(),
      Service.find(svcQuery)
        .select(
          "serviceId providerServiceId name description categoryId platform type minQuantity maxQuantity pricePer1000 averageTime estimatedDelivery providerId refillAvailable refillDays cancelAvailable status isPopular sortOrder"
        )
        .populate("categoryId", "name slug platform")
        .sort({ name: 1 })
        .lean(),
      Provider.find({}).select("_id apiUrl").lean(),
    ]);

    const providerServerMap = new Map(
      providers.map((p) => [p._id.toString(), getServerKeyFromProviderUrl(p.apiUrl)])
    );

    const mappedServices = services.map((s) => {
      const pid = s.providerId ? String(s.providerId) : "";
      const rest = { ...s, providerId: undefined };
      const cleanName = decodeHtmlEntities(s.name || "");
      return {
        ...rest,
        name: cleanName,
        description: decodeHtmlEntities(s.description || ""),
        refillAvailable: isServiceRefillEnabled({
          refillAvailable: s.refillAvailable,
          name: cleanName,
        }),
        server: providerServerMap.get(pid) || ("direct" as const),
      };
    });

    return NextResponse.json({
      isDemoFallback: false,
      platforms: SUPPORTED_PLATFORMS,
      categories,
      services: mappedServices,
    });
  } catch (err) {
    console.error("[API:Services:GET]", err);
    return NextResponse.json(
      { error: "Unable to load services catalog." },
      { status: 500 }
    );
  }
}
