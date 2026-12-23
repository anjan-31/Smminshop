import { calculateOrderPrice, roundInr } from "./utils";

export interface SmartComboQuantityResult {
  baselineViews: number;
  baselineLikes: number;
  baselineSource: "profile_avg" | "post_current" | "minimum_default";
  targetViews: number;
  targetLikes: number;
  currentViews: number;
  currentLikes: number;
  netNeededViews: number;
  netNeededLikes: number;
  viewsAlreadyMet: boolean;
  likesAlreadyMet: boolean;
  recommendedViews: number;
  recommendedLikes: number;
  viewsClampedToMin: boolean;
  likesClampedToMin: boolean;
}

/**
 * Compute Target (+boost%), subtract current link Views/Likes, and clamp to service limits.
 */
export function calculateSmartComboQuantities(params: {
  avgViews?: number | null;
  currentPostViews?: number | null;
  avgLikes?: number | null;
  currentPostLikes?: number | null;
  viewsBoostPercent: number;
  likesBoostPercent: number;
  likesToViewsRatioPercent: number;
  viewsMin: number;
  viewsMax: number;
  likesMin: number;
  likesMax: number;
}): SmartComboQuantityResult {
  const viewsMin = Math.max(1, Math.floor(params.viewsMin));
  const viewsMax = Math.max(viewsMin, Math.floor(params.viewsMax));
  const likesMin = Math.max(1, Math.floor(params.likesMin));
  const likesMax = Math.max(likesMin, Math.floor(params.likesMax));

  const cleanAvgViews =
    typeof params.avgViews === "number" &&
    Number.isFinite(params.avgViews) &&
    params.avgViews > 0
      ? Math.floor(params.avgViews)
      : 0;
  const cleanPostViews =
    typeof params.currentPostViews === "number" &&
    Number.isFinite(params.currentPostViews) &&
    params.currentPostViews > 0
      ? Math.floor(params.currentPostViews)
      : 0;

  let baselineViews = 0;
  let baselineSource: "profile_avg" | "post_current" | "minimum_default" =
    "minimum_default";
  if (cleanAvgViews > 0) {
    baselineViews = cleanAvgViews;
    baselineSource = "profile_avg";
  } else if (cleanPostViews > 0) {
    baselineViews = cleanPostViews;
    baselineSource = "post_current";
  }

  const boostV = Math.max(0, Number(params.viewsBoostPercent) || 0);
  const boostL = Math.max(0, Number(params.likesBoostPercent) || 0);
  const ratioL = Math.min(
    100,
    Math.max(1, Number(params.likesToViewsRatioPercent) || 10)
  );

  const targetViews =
    baselineViews > 0
      ? Math.round(baselineViews * (1 + boostV / 100))
      : viewsMin;
  const viewsAlreadyMet = cleanPostViews > 0 && targetViews <= cleanPostViews;
  const netNeededViews = Math.max(0, targetViews - cleanPostViews);
  const viewsClampedToMin = netNeededViews < viewsMin;
  const recommendedViews = Math.min(
    viewsMax,
    Math.max(viewsMin, netNeededViews)
  );

  const cleanAvgLikes =
    typeof params.avgLikes === "number" &&
    Number.isFinite(params.avgLikes) &&
    params.avgLikes > 0
      ? Math.floor(params.avgLikes)
      : 0;
  const cleanPostLikes =
    typeof params.currentPostLikes === "number" &&
    Number.isFinite(params.currentPostLikes) &&
    params.currentPostLikes > 0
      ? Math.floor(params.currentPostLikes)
      : 0;

  const baselineLikes = cleanAvgLikes > 0 ? cleanAvgLikes : cleanPostLikes;
  const targetLikes =
    baselineLikes > 0
      ? Math.round(baselineLikes * (1 + boostL / 100))
      : Math.round(targetViews * (ratioL / 100));
  const likesAlreadyMet = cleanPostLikes > 0 && targetLikes <= cleanPostLikes;
  const netNeededLikes = Math.max(0, targetLikes - cleanPostLikes);
  const likesClampedToMin = netNeededLikes < likesMin;
  const recommendedLikes = Math.min(
    likesMax,
    Math.max(likesMin, netNeededLikes)
  );

  return {
    baselineViews,
    baselineLikes,
    baselineSource,
    targetViews,
    targetLikes,
    currentViews: cleanPostViews,
    currentLikes: cleanPostLikes,
    netNeededViews,
    netNeededLikes,
    viewsAlreadyMet,
    likesAlreadyMet,
    recommendedViews,
    recommendedLikes,
    viewsClampedToMin,
    likesClampedToMin,
  };
}

/**
 * Calculate per-leg and total INR pricing matching placeSmmOrder() wallet debits exactly.
 */
export function calculateSmartComboPricing(params: {
  viewsQuantity: number;
  likesQuantity: number;
  viewsPricePer1000: number;
  likesPricePer1000: number;
  viewsProviderRatePer1000?: number;
  likesProviderRatePer1000?: number;
}): {
  viewsCharge: number;
  likesCharge: number;
  totalCharge: number;
  viewsProviderCost: number;
  likesProviderCost: number;
  totalProviderCost: number;
  estimatedProfit: number;
} {
  const viewsCharge = Math.max(
    0.01,
    calculateOrderPrice(params.viewsQuantity, params.viewsPricePer1000).total
  );
  const likesCharge = Math.max(
    0.01,
    calculateOrderPrice(params.likesQuantity, params.likesPricePer1000).total
  );
  const totalCharge = roundInr(viewsCharge + likesCharge, 2);

  const viewsProviderCost = roundInr(
    (params.viewsQuantity / 1000) *
      Math.max(0, params.viewsProviderRatePer1000 || 0),
    4
  );
  const likesProviderCost = roundInr(
    (params.likesQuantity / 1000) *
      Math.max(0, params.likesProviderRatePer1000 || 0),
    4
  );
  const totalProviderCost = roundInr(viewsProviderCost + likesProviderCost, 4);
  const estimatedProfit = roundInr(totalCharge - totalProviderCost, 2);

  return {
    viewsCharge,
    likesCharge,
    totalCharge,
    viewsProviderCost,
    likesProviderCost,
    totalProviderCost,
    estimatedProfit,
  };
}
