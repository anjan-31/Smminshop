"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Heart,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useToast } from "./ToastProvider";
import {
  calculateSmartComboPricing,
  calculateSmartComboQuantities,
  type SmartComboQuantityResult,
} from "@/lib/smartComboMath";
import { formatInr, formatNumber, roundInr } from "@/lib/utils";

interface ServiceLegMeta {
  serviceId: number;
  name: string;
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
  providerRatePer1000?: number;
}

interface MediaSample {
  shortcode: string;
  permalink: string;
  mediaType: "reel" | "video" | "image" | "carousel";
  views: number | null;
  likes: number | null;
  timestamp?: string;
}

interface PreviewPayload {
  enabled: boolean;
  comboSourceName: string;
  analysis: {
    fetched: boolean;
    requiresManualInput: boolean;
    source: string;
    parsed: {
      valid: boolean;
      kind: "profile" | "reel" | "post" | "invalid";
      normalizedUrl: string;
      username: string;
      shortcode: string;
      reason?: string;
    };
    username: string;
    followersCount: number | null;
    currentPostViews: number | null;
    currentPostLikes: number | null;
    avgViews: number | null;
    avgLikes: number | null;
    sampleCount: number;
    recentPosts: MediaSample[];
    suggestedTargetMediaUrl: string;
    statusNote: string;
  };
  recommendation: SmartComboQuantityResult;
  services: {
    views: ServiceLegMeta;
    likes: ServiceLegMeta;
  };
  rules: {
    viewsBoostPercent: number;
    likesBoostPercent: number;
    likesToViewsRatioPercent: number;
  };
  pricing: {
    viewsCharge: number;
    likesCharge: number;
    totalCharge: number;
    viewsProviderCost?: number;
    likesProviderCost?: number;
    totalProviderCost?: number;
    estimatedProfit?: number;
  };
}

interface InitialMeta {
  enabled: boolean;
  comboSourceName: string;
  hasAutoAnalyzerApi?: boolean;
  rules: {
    viewsBoostPercent: number;
    likesBoostPercent: number;
    likesToViewsRatioPercent: number;
  };
  services: {
    views: ServiceLegMeta;
    likes: ServiceLegMeta;
  };
}

interface SmartComboRowState {
  id: string;
  linkInput: string;
  targetLink: string;
  manualAvgViews: string;
  manualAvgLikes: string;
  manualCurrentViews: string;
  manualCurrentLikes: string;
  viewsQty: string;
  likesQty: string;
  analyzing: boolean;
  preview: PreviewPayload | null;
}

function makeEmptyRow(
  id: string,
  viewsQty = "110",
  likesQty = "11"
): SmartComboRowState {
  return {
    id,
    linkInput: "",
    targetLink: "",
    manualAvgViews: "100",
    manualAvgLikes: "",
    manualCurrentViews: "0",
    manualCurrentLikes: "0",
    viewsQty,
    likesQty,
    analyzing: false,
    preview: null,
  };
}

function isDirectMediaUrl(val: string): boolean {
  return /instagram\.com\/(?:[^/]+\/)?(?:reel|reels|p|tv)\//i.test(val);
}

export function SmartComboWidget({
  mode,
  walletBalance = 0,
  refreshTrigger = 0,
  onOrderCompleted,
}: {
  mode: "admin" | "user";
  walletBalance?: number;
  refreshTrigger?: number;
  onOrderCompleted?: () => Promise<void> | void;
}) {
  const { showToast } = useToast();
  const isAdmin = mode === "admin";
  const rowSeqRef = useRef(1);
  const hasInitializedQtyRef = useRef(false);

  const [meta, setMeta] = useState<InitialMeta | null>(null);
  const [metaError, setMetaError] = useState("");
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [rows, setRows] = useState<SmartComboRowState[]>(() => [
    makeEmptyRow("row-1"),
  ]);
  const [analyzingAll, setAnalyzingAll] = useState(false);
  const [billingMode, setBillingMode] = useState<"free_direct" | "wallet">(
    isAdmin ? "free_direct" : "wallet"
  );

  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<{
    message: string;
    totalCharged: number;
    pairs: Array<{
      link: string;
      viewsQuantity: number;
      likesQuantity: number;
      viewsOrderNumber: number;
      viewsProviderOrderId?: string;
      viewsStatus: string;
      viewsError?: string;
      likesOrderNumber: number;
      likesProviderOrderId?: string;
      likesStatus: string;
      likesError?: string;
    }>;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const endpoint = isAdmin ? "/api/admin/smart-combo" : "/api/smart-combo";
    fetch(endpoint, { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setMetaError(data.error || "Unable to load Smart Combo configuration.");
          return;
        }
        setMetaError("");

        let nextMeta: InitialMeta | null = null;
        if (isAdmin) {
          const rs = data.resolvedServices;
          if (!rs) {
            setMetaError(
              "Configured Views or Likes services (#5890 / #6095) are missing or paused."
            );
            return;
          }
          nextMeta = {
            enabled: Boolean(data.config?.smartComboEnabled),
            comboSourceName: rs.comboSourceName,
            hasAutoAnalyzerApi: Boolean(data.config?.hasSmartComboApiKey),
            rules: {
              viewsBoostPercent: Number(
                data.config?.smartComboViewsBoostPercent ?? 10
              ),
              likesBoostPercent: Number(
                data.config?.smartComboLikesBoostPercent ?? 10
              ),
              likesToViewsRatioPercent: Number(
                data.config?.smartComboLikesToViewsRatioPercent ?? 10
              ),
            },
            services: {
              views: rs.views,
              likes: rs.likes,
            },
          };
        } else {
          nextMeta = data as InitialMeta;
        }

        setMeta(nextMeta);
        if (nextMeta && !hasInitializedQtyRef.current) {
          hasInitializedQtyRef.current = true;
          const initViews = Math.max(
            nextMeta.services.views.minQuantity,
            Math.round(100 * (1 + nextMeta.rules.viewsBoostPercent / 100))
          );
          const initLikes = Math.max(
            nextMeta.services.likes.minQuantity,
            Math.round(initViews * (nextMeta.rules.likesToViewsRatioPercent / 100))
          );
          setRows((prev) =>
            prev.map((r) => ({
              ...r,
              viewsQty: String(initViews),
              likesQty: String(initLikes),
            }))
          );
        }
      })
      .catch(() => {
        if (active) setMetaError("Network error while loading Smart Combo.");
      })
      .finally(() => {
        if (active) setLoadingMeta(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin, refreshTrigger]);

  const activeServices = useMemo(
    () =>
      rows.find((r) => r.preview)?.preview?.services || meta?.services || null,
    [rows, meta?.services]
  );
  const activeRules = useMemo(
    () =>
      rows.find((r) => r.preview)?.preview?.rules ||
      meta?.rules || {
        viewsBoostPercent: 10,
        likesBoostPercent: 10,
        likesToViewsRatioPercent: 10,
      },
    [rows, meta?.rules]
  );

  const rowBreakdowns = useMemo(() => {
    return rows.map((row) => {
      const viewsNum = Math.max(0, Math.floor(Number(row.viewsQty) || 0));
      const likesNum = Math.max(0, Math.floor(Number(row.likesQty) || 0));
      if (!activeServices) {
        return {
          viewsNum,
          likesNum,
          viewsCharge: 0,
          likesCharge: 0,
          rowTotal: 0,
          rowProviderCost: 0,
          plan: null as SmartComboQuantityResult | null,
        };
      }

      const plan = calculateSmartComboQuantities({
        avgViews: Math.max(0, Math.floor(Number(row.manualAvgViews) || 0)) || null,
        currentPostViews:
          Math.max(0, Math.floor(Number(row.manualCurrentViews) || 0)) || null,
        avgLikes: Math.max(0, Math.floor(Number(row.manualAvgLikes) || 0)) || null,
        currentPostLikes:
          Math.max(0, Math.floor(Number(row.manualCurrentLikes) || 0)) || null,
        viewsBoostPercent: activeRules.viewsBoostPercent,
        likesBoostPercent: activeRules.likesBoostPercent,
        likesToViewsRatioPercent: activeRules.likesToViewsRatioPercent,
        viewsMin: activeServices.views.minQuantity,
        viewsMax: activeServices.views.maxQuantity,
        likesMin: activeServices.likes.minQuantity,
        likesMax: activeServices.likes.maxQuantity,
      });

      const pricing = calculateSmartComboPricing({
        viewsQuantity: viewsNum,
        likesQuantity: likesNum,
        viewsPricePer1000: activeServices.views.pricePer1000,
        likesPricePer1000: activeServices.likes.pricePer1000,
        viewsProviderRatePer1000: activeServices.views.providerRatePer1000,
        likesProviderRatePer1000: activeServices.likes.providerRatePer1000,
      });

      return {
        viewsNum,
        likesNum,
        viewsCharge: pricing.viewsCharge,
        likesCharge: pricing.likesCharge,
        rowTotal: pricing.totalCharge,
        rowProviderCost: pricing.totalProviderCost,
        plan,
      };
    });
  }, [rows, activeServices, activeRules]);

  const summaryTotals = useMemo(() => {
    const totalViews = rowBreakdowns.reduce((s, r) => s + r.viewsNum, 0);
    const totalLikes = rowBreakdowns.reduce((s, r) => s + r.likesNum, 0);
    const totalCharge = roundInr(
      rowBreakdowns.reduce((s, r) => s + r.rowTotal, 0),
      2
    );
    const totalProviderCost = roundInr(
      rowBreakdowns.reduce((s, r) => s + r.rowProviderCost, 0),
      4
    );
    return { totalViews, totalLikes, totalCharge, totalProviderCost };
  }, [rowBreakdowns]);

  function updateRow(rowId: string, updater: (prev: SmartComboRowState) => SmartComboRowState) {
    setRows((prev) => prev.map((r) => (r.id === rowId ? updater(r) : r)));
  }

  function applyManualEstimationToRow(
    rowId: string,
    rawAvgViewsStr: string,
    rawAvgLikesStr: string,
    rawCurrentViewsStr: string,
    rawCurrentLikesStr: string
  ) {
    if (!activeServices) return;
    const plan = calculateSmartComboQuantities({
      avgViews: Math.max(0, Math.floor(Number(rawAvgViewsStr) || 0)) || null,
      currentPostViews:
        Math.max(0, Math.floor(Number(rawCurrentViewsStr) || 0)) || null,
      avgLikes: Math.max(0, Math.floor(Number(rawAvgLikesStr) || 0)) || null,
      currentPostLikes:
        Math.max(0, Math.floor(Number(rawCurrentLikesStr) || 0)) || null,
      viewsBoostPercent: activeRules.viewsBoostPercent,
      likesBoostPercent: activeRules.likesBoostPercent,
      likesToViewsRatioPercent: activeRules.likesToViewsRatioPercent,
      viewsMin: activeServices.views.minQuantity,
      viewsMax: activeServices.views.maxQuantity,
      likesMin: activeServices.likes.minQuantity,
      likesMax: activeServices.likes.maxQuantity,
    });
    updateRow(rowId, (r) => ({
      ...r,
      manualAvgViews: rawAvgViewsStr,
      manualAvgLikes: rawAvgLikesStr,
      manualCurrentViews: rawCurrentViewsStr,
      manualCurrentLikes: rawCurrentLikesStr,
      viewsQty: String(plan.recommendedViews),
      likesQty: String(plan.recommendedLikes),
    }));
  }

  function applyPreviewToRow(
    row: SmartComboRowState,
    data: PreviewPayload
  ): SmartComboRowState {
    const suggestedUrl = data.analysis.suggestedTargetMediaUrl;
    const nextTarget =
      suggestedUrl ||
      (data.analysis.parsed.kind === "reel" || data.analysis.parsed.kind === "post"
        ? data.analysis.parsed.normalizedUrl
        : row.targetLink);

    return {
      ...row,
      analyzing: false,
      preview: data,
      viewsQty: String(data.recommendation.recommendedViews),
      likesQty: String(data.recommendation.recommendedLikes),
      manualAvgViews:
        data.analysis.fetched && data.recommendation.baselineViews > 0
          ? String(data.recommendation.baselineViews)
          : row.manualAvgViews,
      manualAvgLikes:
        data.analysis.fetched && data.recommendation.baselineLikes > 0
          ? String(data.recommendation.baselineLikes)
          : "",
      manualCurrentViews: String(data.recommendation.currentViews || 0),
      manualCurrentLikes: String(data.recommendation.currentLikes || 0),
      targetLink: nextTarget || row.linkInput.trim(),
    };
  }

  async function handleAnalyzeRow(rowId: string) {
    const targetRow = rows.find((r) => r.id === rowId);
    const cleanInput = targetRow?.linkInput.trim() || "";
    if (!cleanInput) {
      showToast("Paste an Instagram Reel, Post, or profile link first.", "error");
      return;
    }

    updateRow(rowId, (r) => ({ ...r, analyzing: true }));
    setOrderResult(null);
    try {
      const endpoint = isAdmin
        ? "/api/admin/smart-combo/analyze"
        : "/api/smart-combo/analyze";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link: cleanInput }),
      });
      const data = (await res.json()) as PreviewPayload & { error?: string };
      if (!res.ok) {
        updateRow(rowId, (r) => ({ ...r, analyzing: false }));
        showToast(data.error || "Could not analyze Instagram link.", "error");
        return;
      }

      updateRow(rowId, (r) => applyPreviewToRow(r, data));
      showToast(
        data.analysis.fetched
          ? `Analyzed! ${formatNumber(data.recommendation.recommendedViews)} Views + ${formatNumber(data.recommendation.recommendedLikes)} Likes suggested.`
          : "Link checked! Enter average views for this link below.",
        data.analysis.fetched ? "success" : "info"
      );
    } catch {
      updateRow(rowId, (r) => ({ ...r, analyzing: false }));
      showToast("Network error analyzing Instagram link.", "error");
    }
  }

  async function handleAnalyzeAll() {
    const validIndices = rows
      .map((r, idx) => ({ idx, link: r.linkInput.trim() }))
      .filter((x) => x.link.length > 0);
    if (validIndices.length === 0) {
      showToast("Enter at least one Instagram link first.", "error");
      return;
    }

    setAnalyzingAll(true);
    setOrderResult(null);
    setRows((prev) =>
      prev.map((r) => (r.linkInput.trim() ? { ...r, analyzing: true } : r))
    );

    try {
      const endpoint = isAdmin
        ? "/api/admin/smart-combo/analyze"
        : "/api/smart-combo/analyze";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: validIndices.map((x) => ({ link: x.link })),
        }),
      });
      const data = (await res.json()) as {
        results?: PreviewPayload[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.results)) {
        setRows((prev) => prev.map((r) => ({ ...r, analyzing: false })));
        showToast(data.error || "Could not analyze links right now.", "error");
        return;
      }

      setRows((prev) => {
        const next = [...prev];
        validIndices.forEach((entry, resIdx) => {
          const previewItem = data.results?.[resIdx];
          if (previewItem) {
            next[entry.idx] = applyPreviewToRow(next[entry.idx], previewItem);
          } else {
            next[entry.idx] = { ...next[entry.idx], analyzing: false };
          }
        });
        return next;
      });
      showToast(
        `Analyzed ${validIndices.length} link${validIndices.length > 1 ? "s" : ""} independently!`,
        "success"
      );
    } catch {
      setRows((prev) => prev.map((r) => ({ ...r, analyzing: false })));
      showToast("Network error analyzing links.", "error");
    } finally {
      setAnalyzingAll(false);
    }
  }

  function handleAddRow() {
    if (rows.length >= 25 || !activeServices) return;
    rowSeqRef.current += 1;
    const initViews = Math.max(
      activeServices.views.minQuantity,
      Math.round(100 * (1 + activeRules.viewsBoostPercent / 100))
    );
    const initLikes = Math.max(
      activeServices.likes.minQuantity,
      Math.round(initViews * (activeRules.likesToViewsRatioPercent / 100))
    );
    setRows((prev) => [
      ...prev,
      makeEmptyRow(
        `row-${rowSeqRef.current}`,
        String(initViews),
        String(initLikes)
      ),
    ]);
  }

  function handleRemoveRow(rowId: string) {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.id !== rowId)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeServices) return;

    const payloadItems: Array<{
      link: string;
      viewsQuantity: number;
      likesQuantity: number;
    }> = [];

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const bd = rowBreakdowns[i];
      const link = (row.targetLink || row.linkInput).trim();
      if (!link) {
        showToast(`Link #${i + 1}: Please enter an Instagram Reel or Post link.`, "error");
        return;
      }
      if (
        bd.viewsNum < activeServices.views.minQuantity ||
        bd.viewsNum > activeServices.views.maxQuantity
      ) {
        showToast(
          `Link #${i + 1}: Views must be between ${formatNumber(activeServices.views.minQuantity)} and ${formatNumber(activeServices.views.maxQuantity)}.`,
          "error"
        );
        return;
      }
      if (
        bd.likesNum < activeServices.likes.minQuantity ||
        bd.likesNum > activeServices.likes.maxQuantity
      ) {
        showToast(
          `Link #${i + 1}: Likes must be between ${formatNumber(activeServices.likes.minQuantity)} and ${formatNumber(activeServices.likes.maxQuantity)}.`,
          "error"
        );
        return;
      }
      payloadItems.push({
        link,
        viewsQuantity: bd.viewsNum,
        likesQuantity: bd.likesNum,
      });
    }

    setSubmitting(true);
    setOrderResult(null);
    try {
      const endpoint = isAdmin
        ? "/api/admin/smart-combo/order"
        : "/api/smart-combo/order";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: payloadItems,
          ...(isAdmin ? { billingMode } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not place Smart Combo order.", "error");
        return;
      }

      setOrderResult(data);
      showToast(data.message || "Smart Combo order placed!", "success");
      if (onOrderCompleted) {
        await onOrderCompleted();
      }
    } catch {
      showToast("Network error submitting Smart Combo order.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingMeta) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  }

  if (metaError || !activeServices) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        {metaError || "Smart Auto-Combo services are currently unavailable."}
      </div>
    );
  }

  if (!isAdmin && meta && !meta.enabled) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-xs">
        Smart Instagram Auto-Combo is currently paused by the administrator.
      </div>
    );
  }

  const effectiveCharge =
    isAdmin && billingMode === "free_direct" ? 0 : summaryTotals.totalCharge;
  const insufficientWallet =
    (!isAdmin || billingMode === "wallet") && walletBalance < effectiveCharge;

  return (
    <div className="space-y-5">
      {orderResult && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span>{orderResult.message}</span>
            </div>
            <Link
              href={isAdmin ? "/admin/orders" : "/dashboard/orders"}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              View Orders
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-1.5 text-xs text-emerald-900">
            {orderResult.pairs.map((p, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white/80 px-3 py-2 border border-emerald-200/80"
              >
                <div className="font-semibold truncate">{p.link}</div>
                <div className="mt-1 flex flex-wrap gap-3 text-[11px]">
                  <span>
                    Views Order #{p.viewsOrderNumber} (
                    {formatNumber(p.viewsQuantity)} · {p.viewsStatus}
                    {p.viewsProviderOrderId
                      ? ` · Provider #${p.viewsProviderOrderId}`
                      : ""}
                    )
                  </span>
                  <span>
                    Likes Order #{p.likesOrderNumber} (
                    {formatNumber(p.likesQuantity)} · {p.likesStatus}
                    {p.likesProviderOrderId
                      ? ` · Provider #${p.likesProviderOrderId}`
                      : ""}
                    )
                  </span>
                </div>
                {(p.viewsError || p.likesError) && (
                  <div className="mt-1 text-[11px] font-semibold text-rose-700">
                    Provider note: {p.viewsError || p.likesError}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-5 lg:col-span-7"
        >
          {/* Header & Multi-Link Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. Paste Instagram Link{rows.length > 1 ? `s (${rows.length})` : ""}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  <Sparkles className="h-3 w-3" />+{activeRules.viewsBoostPercent}%
                  Smart Boost
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Uses{" "}
                <span className="font-semibold text-slate-700">
                  {meta?.comboSourceName || "Combo Offer"}
                </span>{" "}
                (#{activeServices.views.serviceId} Views + #
                {activeServices.likes.serviceId} Likes) — each link gets its own
                Views, Likes &amp; live Price.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {rows.length > 1 && (
                <button
                  type="button"
                  disabled={analyzingAll}
                  onClick={() => void handleAnalyzeAll()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {analyzingAll ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {analyzingAll ? "Analyzing All..." : "Analyze All Links"}
                </button>
              )}
              <button
                type="button"
                disabled={rows.length >= 25}
                onClick={handleAddRow}
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Link ({rows.length}/25)
              </button>
            </div>
          </div>

          {/* Per-Link Independent Cards */}
          <div className="space-y-4">
            {rows.map((row, idx) => {
              const bd = rowBreakdowns[idx];
              const isProfilePreview =
                row.preview?.analysis.parsed.kind === "profile" ||
                (!isDirectMediaUrl(row.linkInput) &&
                  Boolean(row.preview?.analysis.recentPosts.length));

              return (
                <div
                  key={row.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5"
                >
                  {/* Card Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-indigo-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                        Link #{idx + 1}
                      </span>
                      {row.preview?.analysis.username && (
                        <span className="rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-800">
                          @{row.preview.analysis.username}
                        </span>
                      )}
                      {row.preview && (
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            row.preview.analysis.fetched
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {row.preview.analysis.fetched ? "Auto Analyzed" : "Manual Mode"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-extrabold text-slate-900">
                        {formatInr(bd.rowTotal)}
                      </span>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          title={`Remove Link #${idx + 1}`}
                          aria-label={`Remove Link #${idx + 1}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Link Input + Per-Row Analyze Button */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-600" />
                      <input
                        type="text"
                        required
                        value={row.linkInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateRow(row.id, (r) => ({
                            ...r,
                            linkInput: val,
                            targetLink: isDirectMediaUrl(val)
                              ? val
                              : r.targetLink === r.linkInput
                                ? val
                                : r.targetLink,
                          }));
                        }}
                        placeholder="https://www.instagram.com/reel/... or @username"
                        className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-indigo-500"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={row.analyzing || analyzingAll || !row.linkInput.trim()}
                      onClick={() => void handleAnalyzeRow(row.id)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {row.analyzing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      {row.analyzing ? "Checking..." : "Analyze"}
                    </button>
                  </div>

                  {/* Per-Row Analysis Result + Stats */}
                  {row.preview && (
                    <div className="space-y-2.5">
                      <div
                        className={`rounded-xl border px-3 py-1.5 text-[11px] font-medium ${
                          row.preview.analysis.fetched
                            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                            : "border-amber-200 bg-amber-50 text-amber-900"
                        }`}
                      >
                        {row.preview.analysis.statusNote}
                      </div>

                      {row.preview.analysis.fetched && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                          {row.preview.analysis.followersCount !== null && (
                            <div className="rounded-xl bg-white p-2 border border-slate-200">
                              <div className="text-[10px] text-slate-500 flex items-center gap-1">
                                <Users className="h-3 w-3" /> Followers
                              </div>
                              <div className="font-bold text-slate-900">
                                {formatNumber(row.preview.analysis.followersCount)}
                              </div>
                            </div>
                          )}
                          <div className="rounded-xl bg-white p-2 border border-slate-200">
                            <div className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Eye className="h-3 w-3 text-indigo-600" /> Detected
                              Views
                            </div>
                            <div className="font-bold text-slate-900">
                              {row.preview.recommendation.baselineViews > 0
                                ? formatNumber(row.preview.recommendation.baselineViews)
                                : "—"}
                            </div>
                          </div>
                          <div className="rounded-xl bg-white p-2 border border-slate-200">
                            <div className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Heart className="h-3 w-3 text-pink-600" /> Detected
                              Likes
                            </div>
                            <div className="font-bold text-slate-900">
                              {row.preview.recommendation.baselineLikes > 0
                                ? formatNumber(row.preview.recommendation.baselineLikes)
                                : `Auto (${activeRules.likesToViewsRatioPercent}%)`}
                            </div>
                          </div>
                        </div>
                      )}

                      {row.preview.analysis.recentPosts.length > 0 && (
                        <div>
                          <div className="mb-1 text-[11px] font-bold text-slate-600">
                            Pick target Reel/Post for Link #{idx + 1} (auto-subtracts its current Views/Likes):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {row.preview.analysis.recentPosts.slice(0, 6).map((post, pIdx) => (
                              <button
                                key={post.permalink || pIdx}
                                type="button"
                                onClick={() => {
                                  if (!activeServices) return;
                                  const nextCurV = String(post.views ?? 0);
                                  const nextCurL = String(post.likes ?? 0);
                                  const nextPlan = calculateSmartComboQuantities({
                                    avgViews:
                                      Math.max(0, Math.floor(Number(row.manualAvgViews) || 0)) ||
                                      null,
                                    currentPostViews: post.views ?? 0,
                                    avgLikes:
                                      Math.max(0, Math.floor(Number(row.manualAvgLikes) || 0)) ||
                                      null,
                                    currentPostLikes: post.likes ?? 0,
                                    viewsBoostPercent: activeRules.viewsBoostPercent,
                                    likesBoostPercent: activeRules.likesBoostPercent,
                                    likesToViewsRatioPercent:
                                      activeRules.likesToViewsRatioPercent,
                                    viewsMin: activeServices.views.minQuantity,
                                    viewsMax: activeServices.views.maxQuantity,
                                    likesMin: activeServices.likes.minQuantity,
                                    likesMax: activeServices.likes.maxQuantity,
                                  });
                                  updateRow(row.id, (r) => ({
                                    ...r,
                                    targetLink: post.permalink,
                                    manualCurrentViews: nextCurV,
                                    manualCurrentLikes: nextCurL,
                                    viewsQty: String(nextPlan.recommendedViews),
                                    likesQty: String(nextPlan.recommendedLikes),
                                  }));
                                }}
                                className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                                  row.targetLink === post.permalink
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                    : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                                }`}
                              >
                                {post.mediaType === "reel" ? "Reel" : "Post"} #{pIdx + 1}
                                {post.views !== null
                                  ? ` · ${formatNumber(post.views)}v`
                                  : ""}
                                {post.likes !== null
                                  ? ` · ${formatNumber(post.likes)}l`
                                  : ""}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {isProfilePreview && (
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-700">
                        Target Reel / Post URL for Link #{idx + 1}
                      </label>
                      <input
                        type="text"
                        required
                        value={row.targetLink}
                        onChange={(e) =>
                          updateRow(row.id, (r) => ({
                            ...r,
                            targetLink: e.target.value,
                          }))
                        }
                        placeholder="https://www.instagram.com/reel/..."
                        className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                  )}

                  {/* Per-Row Avg Target vs Already on Link (-) Breakdown Strip */}
                  {bd.plan && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div className="rounded-xl border border-slate-200 bg-white p-2">
                        <div className="text-[10px] text-slate-500">
                          Profile Avg
                        </div>
                        <div className="font-bold text-slate-900">
                          {formatNumber(bd.plan.baselineViews)}v /{" "}
                          {bd.plan.baselineLikes > 0
                            ? `${formatNumber(bd.plan.baselineLikes)}l`
                            : "Auto"}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-2">
                        <div className="text-[10px] text-slate-500">
                          Target (+{activeRules.viewsBoostPercent}%)
                        </div>
                        <div className="font-bold text-indigo-700">
                          {formatNumber(bd.plan.targetViews)}v /{" "}
                          {formatNumber(bd.plan.targetLikes)}l
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-2">
                        <div className="text-[10px] text-slate-500">
                          On Link Already (−)
                        </div>
                        <div className="font-bold text-rose-700">
                          −{formatNumber(bd.plan.currentViews)}v / −
                          {formatNumber(bd.plan.currentLikes)}l
                        </div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2">
                        <div className="text-[10px] font-semibold text-emerald-800">
                          Remaining Needed
                        </div>
                        <div className="font-extrabold text-emerald-900">
                          {formatNumber(bd.plan.netNeededViews)}v /{" "}
                          {formatNumber(bd.plan.netNeededLikes)}l
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Per-Row Avg & Current Views/Likes Estimator */}
                  <div className="grid gap-2 sm:grid-cols-5">
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-slate-600">
                        Profile Avg Views
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={row.manualAvgViews}
                        onChange={(e) =>
                          applyManualEstimationToRow(
                            row.id,
                            e.target.value,
                            row.manualAvgLikes,
                            row.manualCurrentViews,
                            row.manualCurrentLikes
                          )
                        }
                        placeholder="100"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-rose-700">
                        On Link Views (−)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={row.manualCurrentViews}
                        onChange={(e) =>
                          applyManualEstimationToRow(
                            row.id,
                            row.manualAvgViews,
                            row.manualAvgLikes,
                            e.target.value,
                            row.manualCurrentLikes
                          )
                        }
                        placeholder="0"
                        className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-rose-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-slate-600">
                        Avg Likes
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={row.manualAvgLikes}
                        onChange={(e) =>
                          applyManualEstimationToRow(
                            row.id,
                            row.manualAvgViews,
                            e.target.value,
                            row.manualCurrentViews,
                            row.manualCurrentLikes
                          )
                        }
                        placeholder={`Auto (${activeRules.likesToViewsRatioPercent}%)`}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-rose-700">
                        On Link Likes (−)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={row.manualCurrentLikes}
                        onChange={(e) =>
                          applyManualEstimationToRow(
                            row.id,
                            row.manualAvgViews,
                            row.manualAvgLikes,
                            row.manualCurrentViews,
                            e.target.value
                          )
                        }
                        placeholder="0"
                        className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-rose-400"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() =>
                          applyManualEstimationToRow(
                            row.id,
                            row.manualAvgViews,
                            row.manualAvgLikes,
                            row.manualCurrentViews,
                            row.manualCurrentLikes
                          )
                        }
                        className="w-full rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        Recalc
                      </button>
                    </div>
                  </div>

                  {/* Per-Row Independent Views & Likes Quantities */}
                  <div className="grid gap-3 sm:grid-cols-2 pt-1 border-t border-slate-200/80">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold text-slate-700">
                          Views to Add (#{activeServices.views.serviceId})
                        </label>
                        <span className="text-[11px] font-bold text-indigo-700">
                          {formatInr(bd.viewsCharge)}
                        </span>
                      </div>
                      <input
                        type="number"
                        required
                        min={activeServices.views.minQuantity}
                        max={activeServices.views.maxQuantity}
                        value={row.viewsQty}
                        onChange={(e) =>
                          updateRow(row.id, (r) => ({
                            ...r,
                            viewsQty: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
                      />
                      {bd.plan && (bd.plan.viewsAlreadyMet || bd.plan.viewsClampedToMin) && (
                        <p className="mt-1 text-[10px] text-amber-700 font-medium">
                          {bd.plan.viewsAlreadyMet
                            ? `Link already above target (${formatNumber(bd.plan.currentViews)} >= ${formatNumber(bd.plan.targetViews)}); using provider min ${formatNumber(activeServices.views.minQuantity)}.`
                            : `Needed ${formatNumber(bd.plan.netNeededViews)}; adjusted to provider min ${formatNumber(activeServices.views.minQuantity)}.`}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold text-slate-700">
                          Likes to Add (#{activeServices.likes.serviceId})
                        </label>
                        <span className="text-[11px] font-bold text-pink-700">
                          {formatInr(bd.likesCharge)}
                        </span>
                      </div>
                      <input
                        type="number"
                        required
                        min={activeServices.likes.minQuantity}
                        max={activeServices.likes.maxQuantity}
                        value={row.likesQty}
                        onChange={(e) =>
                          updateRow(row.id, (r) => ({
                            ...r,
                            likesQty: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
                      />
                      {bd.plan && (bd.plan.likesAlreadyMet || bd.plan.likesClampedToMin) && (
                        <p className="mt-1 text-[10px] text-amber-700 font-medium">
                          {bd.plan.likesAlreadyMet
                            ? `Link already above target (${formatNumber(bd.plan.currentLikes)} >= ${formatNumber(bd.plan.targetLikes)}); using provider min ${formatNumber(activeServices.likes.minQuantity)}.`
                            : `Needed ${formatNumber(bd.plan.netNeededLikes)}; adjusted to provider min ${formatNumber(activeServices.likes.minQuantity)}.`}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {isAdmin && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 space-y-2">
              <div className="text-xs font-bold text-indigo-950">
                Admin Dispatch Billing Mode
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="billingMode"
                    checked={billingMode === "free_direct"}
                    onChange={() => setBillingMode("free_direct")}
                  />
                  Free Direct Dispatch (₹0 internal record)
                </label>
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="billingMode"
                    checked={billingMode === "wallet"}
                    onChange={() => setBillingMode("wallet")}
                  />
                  Charge Admin Wallet ({formatInr(summaryTotals.totalCharge)})
                </label>
              </div>
            </div>
          )}

          {/* Itemized & Grand Total Price Summary */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
            {rows.map((row, idx) => {
              const bd = rowBreakdowns[idx];
              return (
                <div
                  key={row.id}
                  className="flex flex-wrap justify-between gap-2 text-xs text-slate-600"
                >
                  <span className="truncate max-w-[70%]">
                    Link #{idx + 1} ({formatNumber(bd.viewsNum)} Views +{" "}
                    {formatNumber(bd.likesNum)} Likes)
                  </span>
                  <span className="font-semibold text-slate-800">
                    {formatInr(bd.rowTotal)}
                  </span>
                </div>
              );
            })}

            {isAdmin && (
              <div className="flex justify-between text-xs text-indigo-700 font-semibold pt-1 border-t border-slate-200/70">
                <span>
                  Total Provider API Cost ({rows.length} link
                  {rows.length > 1 ? "s" : ""})
                </span>
                <span>{formatInr(summaryTotals.totalProviderCost)}</span>
              </div>
            )}

            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
              <span>
                {isAdmin && billingMode === "free_direct"
                  ? "User Wallet Charge (Direct Free)"
                  : `Total Charge (${formatNumber(summaryTotals.totalViews)} Views + ${formatNumber(summaryTotals.totalLikes)} Likes)`}
              </span>
              <span>{formatInr(effectiveCharge)}</span>
            </div>

            {insufficientWallet && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                <span className="inline-flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  Insufficient wallet balance ({formatInr(walletBalance)})
                </span>
                <Link href="/dashboard/add-funds" className="underline">
                  Add Funds
                </Link>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || insufficientWallet}
            className="flex w-full items-center justify-center gap-2 rounded-xl gradient-primary px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 disabled:opacity-60"
          >
            <ShoppingBag className="h-4 w-4" />
            {submitting
              ? "Placing Smart Combo..."
              : isAdmin && billingMode === "free_direct"
                ? `Dispatch ${rows.length} Link${rows.length > 1 ? "s" : ""} (${formatNumber(summaryTotals.totalViews)} Views + ${formatNumber(summaryTotals.totalLikes)} Likes)`
                : `Confirm Smart Combo (${formatInr(effectiveCharge)})`}
          </button>
        </form>

        {/* Info Sidebar */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
              <Sparkles className="h-4 w-4" />
              Active Combo Legs (Live Pricing)
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                <span className="flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-indigo-600" /> Views Service (#
                  {activeServices.views.serviceId})
                </span>
                <span className="text-indigo-700">
                  {formatInr(activeServices.views.pricePer1000)}/1K
                </span>
              </div>
              <p className="text-xs text-slate-600">{activeServices.views.name}</p>
              <p className="text-[11px] text-slate-400">
                Min: {formatNumber(activeServices.views.minQuantity)} · Max:{" "}
                {formatNumber(activeServices.views.maxQuantity)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                <span className="flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-pink-600" /> Likes Service (#
                  {activeServices.likes.serviceId})
                </span>
                <span className="text-pink-700">
                  {formatInr(activeServices.likes.pricePer1000)}/1K
                </span>
              </div>
              <p className="text-xs text-slate-600">{activeServices.likes.name}</p>
              <p className="text-[11px] text-slate-400">
                Min: {formatNumber(activeServices.likes.minQuantity)} · Max:{" "}
                {formatNumber(activeServices.likes.maxQuantity)}
              </p>
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 text-xs text-slate-700 space-y-1">
              <div className="font-bold text-indigo-950">
                Target − Current Formula
              </div>
              <p>
                • Computes creator&apos;s average Target (
                <strong>+{activeRules.viewsBoostPercent}%</strong>), then{" "}
                <strong>subtracts</strong> the Views &amp; Likes already on that
                link so you only order what&apos;s still needed.
              </p>
              <p>
                • Add multiple links — each link gets its own Views, Likes, and
                live service Price summed into the total.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
