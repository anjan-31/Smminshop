import { Types } from "mongoose";
import { IOrder, IService, Order, Wallet } from "@/models";
import type { IAdminSetting } from "@/models/AdminSetting";
import { dispatchOrderToProvider, OrderError, placeSmmOrder } from "./orders";
import { getFreshSmartComboSettings, getNextOrderNumber } from "./settings";
import {
  analyzeInstagramTarget,
  calculateSmartComboPricing,
  calculateSmartComboQuantities,
  parseInstagramTarget,
  resolveSmartComboServices,
  type InstagramAnalysisResult,
  type ResolvedSmartComboServices,
} from "./smartCombo";
import { formatInr, roundInr, sanitizeLink } from "./utils";

function assembleSmartComboPreviewItem(params: {
  settings: IAdminSetting;
  resolved: ResolvedSmartComboServices;
  analysis: InstagramAnalysisResult;
  manualAvgViews?: number;
  manualAvgLikes?: number;
  manualCurrentViews?: number;
  manualCurrentLikes?: number;
  includeAdminMargins?: boolean;
}) {
  const { settings, resolved, analysis } = params;
  const { comboService, viewsService, likesService } = resolved;

  const effectiveAvgViews =
    typeof params.manualAvgViews === "number" && params.manualAvgViews > 0
      ? params.manualAvgViews
      : analysis.avgViews;
  const effectiveAvgLikes =
    typeof params.manualAvgLikes === "number" && params.manualAvgLikes > 0
      ? params.manualAvgLikes
      : analysis.avgLikes;
  const effectiveCurrentViews =
    typeof params.manualCurrentViews === "number" && params.manualCurrentViews >= 0
      ? params.manualCurrentViews
      : analysis.currentPostViews;
  const effectiveCurrentLikes =
    typeof params.manualCurrentLikes === "number" && params.manualCurrentLikes >= 0
      ? params.manualCurrentLikes
      : analysis.currentPostLikes;

  const qtyPlan = calculateSmartComboQuantities({
    avgViews: effectiveAvgViews,
    currentPostViews: effectiveCurrentViews,
    avgLikes: effectiveAvgLikes,
    currentPostLikes: effectiveCurrentLikes,
    viewsBoostPercent: Number(settings.smartComboViewsBoostPercent ?? 10),
    likesBoostPercent: Number(settings.smartComboLikesBoostPercent ?? 10),
    likesToViewsRatioPercent: Number(
      settings.smartComboLikesToViewsRatioPercent ?? 10
    ),
    viewsMin: viewsService.minQuantity,
    viewsMax: viewsService.maxQuantity,
    likesMin: likesService.minQuantity,
    likesMax: likesService.maxQuantity,
  });

  const pricing = calculateSmartComboPricing({
    viewsQuantity: qtyPlan.recommendedViews,
    likesQuantity: qtyPlan.recommendedLikes,
    viewsPricePer1000: viewsService.pricePer1000,
    likesPricePer1000: likesService.pricePer1000,
    viewsProviderRatePer1000: viewsService.providerRatePer1000,
    likesProviderRatePer1000: likesService.providerRatePer1000,
  });

  return {
    enabled: settings.smartComboEnabled !== false,
    comboSourceName: comboService?.name || "5K Views + 50 Likes Combo Offer",
    analysis,
    recommendation: qtyPlan,
    services: {
      views: {
        serviceId: viewsService.serviceId,
        name: viewsService.name,
        minQuantity: viewsService.minQuantity,
        maxQuantity: viewsService.maxQuantity,
        pricePer1000: viewsService.pricePer1000,
        ...(params.includeAdminMargins
          ? { providerRatePer1000: viewsService.providerRatePer1000 }
          : {}),
      },
      likes: {
        serviceId: likesService.serviceId,
        name: likesService.name,
        minQuantity: likesService.minQuantity,
        maxQuantity: likesService.maxQuantity,
        pricePer1000: likesService.pricePer1000,
        ...(params.includeAdminMargins
          ? { providerRatePer1000: likesService.providerRatePer1000 }
          : {}),
      },
    },
    rules: {
      viewsBoostPercent: Number(settings.smartComboViewsBoostPercent ?? 10),
      likesBoostPercent: Number(settings.smartComboLikesBoostPercent ?? 10),
      likesToViewsRatioPercent: Number(
        settings.smartComboLikesToViewsRatioPercent ?? 10
      ),
    },
    pricing: {
      viewsCharge: pricing.viewsCharge,
      likesCharge: pricing.likesCharge,
      totalCharge: pricing.totalCharge,
      ...(params.includeAdminMargins
        ? {
            viewsProviderCost: pricing.viewsProviderCost,
            likesProviderCost: pricing.likesProviderCost,
            totalProviderCost: pricing.totalProviderCost,
            estimatedProfit: pricing.estimatedProfit,
          }
        : {}),
    },
  };
}

/**
 * Analyze one or multiple Instagram links in parallel with per-link quantities and pricing.
 */
export async function buildSmartComboBatchPreview(params: {
  items: Array<{
    link: string;
    manualAvgViews?: number;
    manualAvgLikes?: number;
    manualCurrentViews?: number;
    manualCurrentLikes?: number;
  }>;
  includeAdminMargins?: boolean;
}) {
  const settings = await getFreshSmartComboSettings();
  const resolved = await resolveSmartComboServices(settings);

  const uniqueKeys = Array.from(
    new Set(params.items.map((item) => item.link.trim()))
  );
  const analysisEntries = await Promise.all(
    uniqueKeys.map(async (rawLink) => {
      const res = await analyzeInstagramTarget(settings, rawLink);
      return [rawLink, res] as const;
    })
  );
  const analysisByRawLink = new Map(analysisEntries);

  const results = params.items.map((item) => {
    const analysis = analysisByRawLink.get(item.link.trim())!;
    return assembleSmartComboPreviewItem({
      settings,
      resolved,
      analysis,
      manualAvgViews: item.manualAvgViews,
      manualAvgLikes: item.manualAvgLikes,
      manualCurrentViews: item.manualCurrentViews,
      manualCurrentLikes: item.manualCurrentLikes,
      includeAdminMargins: params.includeAdminMargins,
    });
  });

  const totals = results.reduce(
    (acc, r) => ({
      totalViews: acc.totalViews + r.recommendation.recommendedViews,
      totalLikes: acc.totalLikes + r.recommendation.recommendedLikes,
      totalCharge: roundInr(acc.totalCharge + r.pricing.totalCharge, 2),
      totalProviderCost: roundInr(
        acc.totalProviderCost + (r.pricing.totalProviderCost || 0),
        4
      ),
      estimatedProfit: roundInr(
        acc.estimatedProfit + (r.pricing.estimatedProfit || 0),
        2
      ),
    }),
    {
      totalViews: 0,
      totalLikes: 0,
      totalCharge: 0,
      totalProviderCost: 0,
      estimatedProfit: 0,
    }
  );

  return {
    results,
    totals,
  };
}

/**
 * Analyze a single Instagram link and return recommended Views, Likes, and live pricing.
 */
export async function buildSmartComboPreview(params: {
  link: string;
  manualAvgViews?: number;
  manualAvgLikes?: number;
  includeAdminMargins?: boolean;
}) {
  const batch = await buildSmartComboBatchPreview({
    items: [params],
    includeAdminMargins: params.includeAdminMargins,
  });
  return batch.results[0];
}

async function placeFreeDirectLegOrder(params: {
  userId: Types.ObjectId;
  service: IService;
  link: string;
  quantity: number;
}): Promise<IOrder> {
  const orderNumber = await getNextOrderNumber();
  const orderCode = `SMM-${orderNumber}`;
  const order = await Order.create({
    orderNumber,
    orderCode,
    userId: params.userId,
    serviceId: params.service._id,
    publicServiceId: params.service.serviceId,
    serviceName: `${params.service.name} [Admin Smart Combo]`,
    platform: params.service.platform,
    link: params.link,
    comments: "",
    quantity: params.quantity,
    unitPricePer1000: 0,
    subtotal: 0,
    discountAmount: 0,
    totalPrice: 0,
    couponCode: "",
    status: "Pending",
    startCount: 0,
    remains: params.quantity,
    providerId: params.service.providerId ?? null,
    refillAvailable: params.service.refillAvailable,
    cancelAvailable: params.service.cancelAvailable,
    source: "web",
    statusHistory: [
      {
        status: "Pending",
        note: "Admin Smart Combo direct dispatch (₹0 internal order)",
        timestamp: new Date(),
      },
    ],
  });

  await dispatchOrderToProvider(order, { service: params.service });

  return order;
}

/**
 * Place paired Smart Combo Views + Likes orders where each link carries its own quantities and price.
 */
export async function placeSmartComboOrders(params: {
  userId: Types.ObjectId;
  items: Array<{ link: string; viewsQuantity: number; likesQuantity: number }>;
  billingMode: "wallet" | "free_direct";
  allowWhenDisabled?: boolean;
}) {
  const settings = await getFreshSmartComboSettings();
  if (!params.allowWhenDisabled && settings.smartComboEnabled === false) {
    throw new OrderError(
      "Smart Auto-Combo is currently paused by the administrator.",
      403
    );
  }

  const { viewsService, likesService } = await resolveSmartComboServices(settings);

  const validatedItems = params.items.map((rawItem, idx) => {
    const cleaned = sanitizeLink(rawItem.link);
    const parsed = parseInstagramTarget(cleaned);
    if (!parsed.valid) {
      throw new OrderError(
        `Link #${idx + 1}: ${parsed.reason || "Invalid Instagram link."}`,
        400
      );
    }
    if (parsed.kind === "profile") {
      throw new OrderError(
        `Link #${idx + 1}: Please select or enter a specific Reel/Post URL instead of only a profile link (${cleaned}).`,
        400
      );
    }

    const viewsQty = Math.floor(Number(rawItem.viewsQuantity));
    const likesQty = Math.floor(Number(rawItem.likesQuantity));
    if (viewsQty < viewsService.minQuantity || viewsQty > viewsService.maxQuantity) {
      throw new OrderError(
        `Link #${idx + 1}: Views quantity must be between ${viewsService.minQuantity} and ${viewsService.maxQuantity}.`,
        400
      );
    }
    if (likesQty < likesService.minQuantity || likesQty > likesService.maxQuantity) {
      throw new OrderError(
        `Link #${idx + 1}: Likes quantity must be between ${likesService.minQuantity} and ${likesService.maxQuantity}.`,
        400
      );
    }

    const pricing = calculateSmartComboPricing({
      viewsQuantity: viewsQty,
      likesQuantity: likesQty,
      viewsPricePer1000: viewsService.pricePer1000,
      likesPricePer1000: likesService.pricePer1000,
      viewsProviderRatePer1000: viewsService.providerRatePer1000,
      likesProviderRatePer1000: likesService.providerRatePer1000,
    });

    return {
      link: parsed.normalizedUrl,
      viewsQty,
      likesQty,
      pricing,
    };
  });

  if (params.billingMode === "wallet") {
    const totalRequired = roundInr(
      validatedItems.reduce((sum, item) => sum + item.pricing.totalCharge, 0),
      2
    );
    const wallet = await Wallet.findOne({ userId: params.userId }).lean();
    const available = wallet?.balance ?? 0;
    if (available < totalRequired) {
      throw new OrderError(
        `Insufficient wallet balance. Need ${formatInr(totalRequired)}, available ${formatInr(available)}.`,
        402
      );
    }
  }

  const placedPairs: Array<{
    link: string;
    viewsQuantity: number;
    likesQuantity: number;
    viewsOrder: IOrder;
    likesOrder: IOrder;
  }> = [];
  let totalCharged = 0;
  let totalProviderCost = 0;
  let totalViewsQuantity = 0;
  let totalLikesQuantity = 0;
  let balanceAfter = 0;

  for (const item of validatedItems) {
    totalProviderCost = roundInr(
      totalProviderCost + item.pricing.totalProviderCost,
      4
    );
    totalViewsQuantity += item.viewsQty;
    totalLikesQuantity += item.likesQty;

    if (params.billingMode === "free_direct") {
      const [viewsOrder, likesOrder] = await Promise.all([
        placeFreeDirectLegOrder({
          userId: params.userId,
          service: viewsService,
          link: item.link,
          quantity: item.viewsQty,
        }),
        placeFreeDirectLegOrder({
          userId: params.userId,
          service: likesService,
          link: item.link,
          quantity: item.likesQty,
        }),
      ]);
      placedPairs.push({
        link: item.link,
        viewsQuantity: item.viewsQty,
        likesQuantity: item.likesQty,
        viewsOrder,
        likesOrder,
      });
    } else {
      const viewsPlaced = await placeSmmOrder({
        userId: params.userId,
        serviceIdentifier: viewsService.serviceId,
        link: item.link,
        quantity: item.viewsQty,
        source: "web",
      });
      const likesPlaced = await placeSmmOrder({
        userId: params.userId,
        serviceIdentifier: likesService.serviceId,
        link: item.link,
        quantity: item.likesQty,
        source: "web",
      });
      totalCharged = roundInr(
        totalCharged + viewsPlaced.order.totalPrice + likesPlaced.order.totalPrice,
        2
      );
      balanceAfter = likesPlaced.balanceAfter;
      placedPairs.push({
        link: item.link,
        viewsQuantity: item.viewsQty,
        likesQuantity: item.likesQty,
        viewsOrder: viewsPlaced.order,
        likesOrder: likesPlaced.order,
      });
    }
  }

  if (params.billingMode === "free_direct") {
    const wallet = await Wallet.findOne({ userId: params.userId }).lean();
    balanceAfter = wallet?.balance ?? 0;
  }

  return {
    pairs: placedPairs,
    viewsServiceName: viewsService.name,
    likesServiceName: likesService.name,
    totalViewsQuantity,
    totalLikesQuantity,
    totalCharged,
    totalProviderCost,
    balanceAfter,
  };
}
