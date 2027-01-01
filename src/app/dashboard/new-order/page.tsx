"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Tag,
  ShoppingBag,
  AlertCircle,
  ArrowRight,
  Plus,
  Sparkles,
  Trash2,
  Search,
  Clipboard,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { SmartComboWidget } from "@/components/SmartComboWidget";
import { AutoOrderWidget } from "@/components/AutoOrderWidget";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { useCurrency } from "@/components/CurrencyProvider";
import { trackEvent } from "@/lib/analytics";
import {
  calculateOrderPrice,
  formatNumber,
  getServiceDisplayRate,
  isServiceRefillEnabled,
  roundInr,
  SUPPORTED_PLATFORMS,
} from "@/lib/utils";

interface ServiceItem {
  _id: string;
  serviceId: number;
  providerServiceId?: string;
  name: string;
  description: string;
  platform: string;
  type?: string;
  categoryId?: { _id: string; name: string } | null;
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
  averageTime?: string;
  estimatedDelivery: string;
  server?: "server1" | "server2" | "server3" | "direct";
  refillAvailable: boolean;
  refillDays: number;
  cancelAvailable: boolean;
  status: string;
  isPopular?: boolean;
}

function NewOrderInner({
  balance,
  isAdmin = false,
  refreshMe,
}: {
  balance: number;
  isAdmin?: boolean;
  refreshMe: () => Promise<void>;
}) {
  const { formatPrice } = useCurrency();
  const searchParams = useSearchParams();
  const preselectedServiceId = searchParams.get("serviceId");
  const initialTab =
    searchParams.get("tab") === "smart-combo"
      ? "smart_combo"
      : searchParams.get("tab") === "auto-order"
      ? "auto_order"
      : "standard";
  const { showToast } = useToast();

  const [orderMode, setOrderMode] = useState<"standard" | "smart_combo" | "auto_order">(initialTab);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [svcSearch, setSvcSearch] = useState("");

  const [platform, setPlatform] = useState<string>("All");
  const [server, setServer] = useState<"server1" | "server2" | "server3">("server1");
  const [allServerFilter, setAllServerFilter] = useState<
    "server1" | "server2" | "server3" | null
  >(null);
  const [categoryId, setCategoryId] = useState<string>("all");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [links, setLinks] = useState<string[]>([""]);
  const [clipboardSupported, setClipboardSupported] = useState(true);
  const [commentsList, setCommentsList] = useState<string[]>([""]);
  const [bulkCommentsMode, setBulkCommentsMode] = useState(false);
  const [quantity, setQuantity] = useState<string>("1000");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    total: number;
    description: string;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<{
    orderNumber: number;
    orderCode: string;
    serviceName: string;
    quantity: number;
    totalPrice: number;
    status: string;
    ordersCount?: number;
    orderNumbers?: number[];
    totalCharged?: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/services?status=active", { cache: "no-store" })
      .then((res) => res.json())
      .then((d) => {
        const list: ServiceItem[] = Array.isArray(d.services) ? d.services : [];
        setServices(list);

        if (preselectedServiceId) {
          const match = list.find(
            (s) =>
              s._id === preselectedServiceId ||
              String(s.serviceId) === preselectedServiceId
          );
          if (match) {
            setPlatform(match.platform);
            if (
              match.server === "server1" ||
              match.server === "server2" ||
              match.server === "server3"
            ) {
              setServer(match.server);
            }
            setCategoryId(match.categoryId?._id || "all");
            setSelectedServiceId(match._id);
            setQuantity(String(Math.max(match.minQuantity, Math.min(1000, match.maxQuantity))));
            return;
          }
        }

        // Default to "All" so every platform/server is available on open.
        setPlatform("All");
        setAllServerFilter(null);
        const firstSvcAll = list.find((s) => s.server === "server1") || list[0];
        if (firstSvcAll) {
          if (firstSvcAll.server === "server2") setServer("server2");
          else if (firstSvcAll.server === "server3") setServer("server3");
          else setServer("server1");
          setSelectedServiceId(firstSvcAll._id);
          setQuantity(String(firstSvcAll.minQuantity));
        }
      })
      .finally(() => setLoading(false));
  }, [preselectedServiceId]);

  const platformHasServer1 = useMemo(
    () =>
      services.some(
        (s) =>
          (platform === "All" || s.platform === platform) &&
          s.server === "server1"
      ),
    [services, platform]
  );
  const platformHasServer2 = useMemo(
    () =>
      services.some(
        (s) =>
          (platform === "All" || s.platform === platform) &&
          s.server === "server2"
      ),
    [services, platform]
  );
  const platformHasServer3 = useMemo(
    () =>
      services.some(
        (s) =>
          (platform === "All" || s.platform === platform) &&
          s.server === "server3"
      ),
    [services, platform]
  );
  const showServerSelector =
    platform !== "Combo Offer" &&
    platform !== "Instagram Comment" &&
    platform !== "Best Service" &&
    (platformHasServer1 || platformHasServer2 || platformHasServer3);

  const servicesForPlatformAndServer = useMemo(() => {
    if (platform === "All") {
      if (allServerFilter) return services.filter((s) => s.server === allServerFilter);
      return services;
    }
    if (platform === "Best Service") {
      return services.filter((s) => s.platform === "Best Service");
    }
    return services.filter((s) => {
      if (s.platform !== platform) return false;
      if (!showServerSelector) return true;
      return s.server === server;
    });
  }, [services, platform, server, showServerSelector, allServerFilter]);

  const categoriesForPlatform = useMemo(() => {
    const map = new Map<string, string>();
    servicesForPlatformAndServer.forEach((s) => {
      if (s.categoryId?._id) {
        map.set(s.categoryId._id, s.categoryId.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [servicesForPlatformAndServer]);

  const servicesForSelection = useMemo(() => {
    const raw = svcSearch.trim();
    const q = raw.toLowerCase();
    const cleanIdQuery = q.replace(/^#/, "");

    if (q) {
      // Search across ALL providers, servers, platforms & categories
      const matches = services.filter((s) => {
        const idStr = String(s.serviceId);
        const provIdStr = String(s.providerServiceId || "").toLowerCase();
        return (
          idStr === cleanIdQuery ||
          idStr.includes(cleanIdQuery) ||
          (provIdStr && (provIdStr === cleanIdQuery || provIdStr.includes(cleanIdQuery))) ||
          s.name.toLowerCase().includes(q) ||
          s.platform.toLowerCase().includes(q) ||
          (s.categoryId?.name || "").toLowerCase().includes(q)
        );
      });
      // Exact serviceId or providerServiceId match always comes first
      matches.sort((a, b) => {
        const aExact =
          String(a.serviceId) === cleanIdQuery ||
          String(a.providerServiceId || "").toLowerCase() === cleanIdQuery
            ? 1
            : 0;
        const bExact =
          String(b.serviceId) === cleanIdQuery ||
          String(b.providerServiceId || "").toLowerCase() === cleanIdQuery
            ? 1
            : 0;
        if (aExact !== bExact) return bExact - aExact;
        const aStarts = String(a.serviceId).startsWith(cleanIdQuery) ? 1 : 0;
        const bStarts = String(b.serviceId).startsWith(cleanIdQuery) ? 1 : 0;
        return bStarts - aStarts;
      });
      return matches;
    }

    return servicesForPlatformAndServer.filter((s) => {
      if (categoryId !== "all" && s.categoryId?._id !== categoryId) {
        return false;
      }
      return true;
    });
  }, [services, servicesForPlatformAndServer, categoryId, svcSearch]);

  const activeService = useMemo(() => {
    return (
      servicesForSelection.find(
        (s) => s._id === selectedServiceId || String(s.serviceId) === selectedServiceId
      ) ||
      servicesForSelection[0] ||
      null
    );
  }, [servicesForSelection, selectedServiceId]);

  const isCustomComments = activeService?.type === "custom_comments";
  const activeLinks = links.filter((l) => l.trim().length > 0);
  const linkCount = Math.max(1, activeLinks.length);

  const cleanedCommentLines = useMemo(
    () =>
      commentsList
        .flatMap((entry) => entry.split(/\r?\n/))
        .map((line) => line.trim())
        .filter((line) => line.length > 0),
    [commentsList]
  );

  const qtyNum = isCustomComments
    ? cleanedCommentLines.length
    : Math.max(0, Math.floor(Number(quantity) || 0));
  const basePricing = useMemo(() => {
    if (!activeService) return { subtotal: 0, discount: 0, total: 0 };
    return calculateOrderPrice(qtyNum, activeService.pricePer1000);
  }, [activeService, qtyNum]);

  const unitTotal = appliedCoupon ? appliedCoupon.total : basePricing.total;
  const totalSubtotal = roundInr(basePricing.subtotal * linkCount, 4);
  const totalDiscount = appliedCoupon
    ? roundInr(appliedCoupon.discount * linkCount, 4)
    : 0;
  const finalTotal = roundInr(unitTotal * linkCount, 4);

  function handleGlobalSearchChange(value: string) {
    setSvcSearch(value);
    const q = value.trim().toLowerCase().replace(/^#/, "");
    if (!q) return;
    const exactMatch = services.find(
      (s) =>
        String(s.serviceId) === q ||
        String(s.providerServiceId || "").toLowerCase() === q
    );
    if (exactMatch) {
      setPlatform(exactMatch.platform);
      if (
        exactMatch.server === "server1" ||
        exactMatch.server === "server2" ||
        exactMatch.server === "server3"
      ) {
        setServer(exactMatch.server);
        setAllServerFilter(null);
      }
      setCategoryId("all");
      setSelectedServiceId(exactMatch._id);
      setQuantity(String(exactMatch.minQuantity));
      setAppliedCoupon(null);
    }
  }

  function handlePlatformChange(nextPlatform: string) {
    setPlatform(nextPlatform);
    setCategoryId("all");
    setAppliedCoupon(null);
    setCommentsList([""]);
    setBulkCommentsMode(false);
    if (nextPlatform !== "All") setAllServerFilter(null);
    const pool =
      nextPlatform === "All"
        ? services
        : nextPlatform === "Best Service"
        ? services.filter((s) => s.platform === "Best Service")
        : services.filter((s) => s.platform === nextPlatform);
    const hasS1 = pool.some((s) => s.server === "server1");
    const hasS2 = pool.some((s) => s.server === "server2");
    const hasS3 = pool.some((s) => s.server === "server3");
    const usesServerSplit =
      nextPlatform !== "Combo Offer" &&
      nextPlatform !== "Instagram Comment" &&
      nextPlatform !== "Best Service" &&
      (hasS1 || hasS2 || hasS3);
    let targetServer = server;
    if (nextPlatform === "All") {
      setAllServerFilter(null);
      targetServer = "server1";
    } else if (usesServerSplit) {
      const hasCurrent =
        (targetServer === "server1" && hasS1) ||
        (targetServer === "server2" && hasS2) ||
        (targetServer === "server3" && hasS3);
      if (!hasCurrent) {
        targetServer = hasS1 ? "server1" : hasS2 ? "server2" : "server3";
        setServer(targetServer);
      }
    }
    const first = pool.find(
      (s) =>
        (!usesServerSplit || s.server === targetServer) &&
        (nextPlatform === "All" ||
          nextPlatform === "Best Service" ||
          s.platform === nextPlatform)
    );
    if (first) {
      setSelectedServiceId(first._id);
      setQuantity(String(first.minQuantity));
    } else {
      setSelectedServiceId("");
    }
  }

  function handleServerChange(nextServer: "server1" | "server2" | "server3") {
    if (platform === "All") {
      setAllServerFilter(nextServer);
      const first = services.find((s) => s.server === nextServer);
      if (first) {
        setSelectedServiceId(first._id);
        setQuantity(String(first.minQuantity));
      } else {
        setSelectedServiceId("");
      }
      return;
    }
    setServer(nextServer);
    setCategoryId("all");
    setAppliedCoupon(null);
    setCommentsList([""]);
    setBulkCommentsMode(false);
    const first = services.find(
      (s) => s.platform === platform && s.server === nextServer
    );
    if (first) {
      setSelectedServiceId(first._id);
      setQuantity(String(first.minQuantity));
    } else {
      setSelectedServiceId("");
    }
  }

  function handleServiceChange(nextId: string) {
    setSelectedServiceId(nextId);
    setAppliedCoupon(null);
    setCommentsList([""]);
    setBulkCommentsMode(false);
    const svc = services.find(
      (s) => s._id === nextId || String(s.serviceId) === nextId
    );
    if (svc) {
      setQuantity(String(svc.minQuantity));
    }
  }

  function handleAddComment() {
    setCommentsList((prev) => [...prev, ""]);
  }

  function handleUpdateComment(index: number, value: string) {
    setCommentsList((prev) =>
      prev.map((item, idx) => (idx === index ? value : item))
    );
    setAppliedCoupon(null);
  }

  function handleRemoveComment(index: number) {
    setCommentsList((prev) =>
      prev.length <= 1 ? [""] : prev.filter((_, idx) => idx !== index)
    );
    setAppliedCoupon(null);
  }

  function handleToggleBulkComments() {
    if (bulkCommentsMode) {
      setBulkCommentsMode(false);
      setCommentsList((prev) => {
        const clean = prev.map((s) => s.trim()).filter(Boolean);
        return clean.length > 0 ? clean : [""];
      });
    } else {
      setBulkCommentsMode(true);
    }
  }

  function handleAddLink() {
    setLinks((prev) => (prev.length >= 25 ? prev : [...prev, ""]));
  }

  function handleUpdateLink(index: number, value: string) {
    setLinks((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  function handleRemoveLink(index: number) {
    setLinks((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
  }

  function looksLikeLink(text: string): boolean {
    const t = text.trim();
    if (t.length < 6 || /\s/.test(t)) return false;
    return /^(https?:\/\/|www\.|(instagram\.com|youtube\.com|youtu\.be|t\.me|telegram\.me|facebook\.com|fb\.watch|tiktok\.com|twitter\.com|x\.com|whatsapp\.com|linkedin\.com|snapchat\.com|spotify\.com|pinterest\.com)\/)/i.test(
      t
    );
  }

  async function tryAutoPasteLink(index: number, silentIfDenied = true) {
    if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
      return;
    }
    if (links[index] && links[index].trim().length > 0) return;
    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text?.trim() || "";
      if (trimmed && looksLikeLink(trimmed)) {
        setLinks((prev) =>
          prev[index]?.trim()
            ? prev
            : prev.map((item, idx) => (idx === index ? trimmed : item))
        );
        showToast("Copied link auto-pasted!", "success");
      }
    } catch {
      if (!silentIfDenied) {
        showToast("Unable to read clipboard. Please paste manually.", "error");
      }
    }
  }

  useEffect(() => {
    const supported =
      typeof navigator !== "undefined" && Boolean(navigator.clipboard?.readText);
    setClipboardSupported(supported);
    if (!supported) return;

    // Auto-fill the first link silently on mount if clipboard permission is already granted
    let cancelled = false;
    navigator.permissions
      ?.query({ name: "clipboard-read" as PermissionName })
      .then((status) => {
        if (!cancelled && status.state === "granted") {
          navigator.clipboard
            .readText()
            .then((text) => {
              const trimmed = text?.trim() || "";
              if (!cancelled && trimmed && looksLikeLink(trimmed)) {
                setLinks((prev) =>
                  prev[0]?.trim() ? prev : [trimmed, ...prev.slice(1)]
                );
              }
            })
            .catch(() => undefined);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  async function handlePasteLink(index: number) {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim().length > 0) {
        handleUpdateLink(index, text.trim());
        showToast("Link pasted from clipboard", "success");
      } else {
        showToast("Clipboard is empty", "error");
      }
    } catch {
      showToast("Unable to read clipboard. Please paste manually.", "error");
    }
  }

  async function handleApplyCoupon() {
    if (!activeService || !couponCode.trim()) return;
    setValidatingCoupon(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim(),
          serviceId: activeService._id,
          quantity: qtyNum,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        showToast(data.error || "Invalid coupon", "error");
        return;
      }
      setAppliedCoupon({
        code: data.code,
        discount: data.discount,
        total: data.total,
        description: data.description || "Discount applied",
      });
      showToast(`Coupon ${data.code} applied!`, "success");
    } catch {
      showToast("Could not validate coupon", "error");
    } finally {
      setValidatingCoupon(false);
    }
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!activeService) return;

    const cleanedLinks = activeLinks.map((item) => item.trim());
    if (cleanedLinks.some((item) => item.length < 3)) {
      showToast(
        cleanedLinks.length > 1
          ? "Please enter a valid target link (min 3 characters) in every row or remove unused rows."
          : "Please enter a valid target social link or username.",
        "error"
      );
      return;
    }

    if (isCustomComments) {
      if (qtyNum < activeService.minQuantity || qtyNum > activeService.maxQuantity) {
        showToast(
          `Please add between ${activeService.minQuantity} and ${activeService.maxQuantity} comments (currently ${qtyNum}).`,
          "error"
        );
        return;
      }
    } else if (
      qtyNum < activeService.minQuantity ||
      qtyNum > activeService.maxQuantity
    ) {
      showToast(
        `Quantity must be between ${activeService.minQuantity} and ${activeService.maxQuantity}.`,
        "error"
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: activeService._id,
          ...(cleanedLinks.length > 1
            ? { links: cleanedLinks }
            : { link: cleanedLinks[0] }),
          quantity: qtyNum,
          ...(isCustomComments ? { comments: cleanedCommentLines } : {}),
          couponCode: appliedCoupon?.code || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to place order", "error");
        return;
      }

      const createdList: Array<{ orderNumber: number; totalPrice: number }> =
        Array.isArray(data.orders) && data.orders.length > 0
          ? data.orders
          : [data.order];

      setPlacedOrder({
        ...data.order,
        ordersCount: data.count ?? createdList.length,
        orderNumbers: createdList.map((o) => o.orderNumber),
        totalCharged: data.totalCharged ?? data.order.totalPrice,
      });
      trackEvent("order_placed", {
        value: data.totalCharged ?? data.order.totalPrice,
        currency: "INR",
        item_id: activeService.serviceId,
      });
      setLinks([""]);
      setCommentsList([""]);
      setBulkCommentsMode(false);
      setAppliedCoupon(null);
      setCouponCode("");
      await refreshMe();
      showToast(data.message || "Order placed!", "success");
    } catch {
      showToast("Network error placing order", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Place a New SMM Order
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Select a platform, choose a service, and enter your public link. Your
            wallet will be charged securely at wholesale INR rates.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setOrderMode("standard")}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              orderMode === "standard"
                ? "gradient-primary text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Standard Order
          </button>
          <button
            type="button"
            onClick={() => setOrderMode("auto_order")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              orderMode === "auto_order"
                ? "gradient-primary text-white shadow-xs"
                : "text-slate-700 hover:text-indigo-700"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Auto Order
          </button>
          <button
            type="button"
            onClick={() => setOrderMode("smart_combo")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              orderMode === "smart_combo"
                ? "gradient-primary text-white shadow-xs"
                : "text-slate-700 hover:text-indigo-700"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Smart Auto-Combo
          </button>
        </div>
      </div>

      {orderMode === "smart_combo" ? (
        <SmartComboWidget
          mode="user"
          walletBalance={balance}
          onOrderCompleted={refreshMe}
        />
      ) : orderMode === "auto_order" ? (
        <AutoOrderWidget
          services={services}
          walletBalance={balance}
          isAdmin={isAdmin}
          onUpdated={refreshMe}
        />
      ) : (
        <>

      {placedOrder && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-extrabold text-emerald-900">
                {(placedOrder.ordersCount ?? 1) > 1
                  ? `${placedOrder.ordersCount} Combo Orders Confirmed (${placedOrder.status})`
                  : `Order #${placedOrder.orderNumber} Confirmed (${placedOrder.status})`}
              </div>
              <p className="mt-0.5 text-xs text-emerald-800">
                {(placedOrder.ordersCount ?? 1) > 1
                  ? `Orders ${placedOrder.orderNumbers?.map((n) => `#${n}`).join(", ")} · ${
                      placedOrder.serviceName
                    } · Total Charged ${formatPrice(
                      placedOrder.totalCharged ?? placedOrder.totalPrice
                    )}`
                  : `${placedOrder.serviceName} · Qty ${formatNumber(
                      placedOrder.quantity
                    )} · Charged ${formatPrice(placedOrder.totalPrice)}`}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            Track in Order History
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {loading ? (
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Order Form */}
          <form
            onSubmit={handleSubmitOrder}
            className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 shadow-xs space-y-3.5 sm:space-y-5 lg:col-span-7"
          >
            {/* Global Search Box — Top of form, searches across ALL providers & servers */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="global-service-search"
                  className="block text-[11px] font-bold uppercase tracking-wider text-indigo-700 sm:text-xs"
                >
                  Quick Search (Any Provider Service ID / Name)
                </label>
                {svcSearch.trim() && (
                  <button
                    type="button"
                    onClick={() => setSvcSearch("")}
                    className="text-[11px] font-semibold text-slate-500 hover:text-indigo-700"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500"
                />
                <input
                  id="global-service-search"
                  type="text"
                  value={svcSearch}
                  onChange={(e) => handleGlobalSearchChange(e.target.value)}
                  placeholder="Enter any Service ID (e.g. 6290) or service name..."
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200 sm:text-sm"
                />
              </div>
              {svcSearch.trim() && (
                <div className="mt-2">
                  <p className="mb-1.5 text-[11px] font-medium text-slate-600">
                    {servicesForSelection.length === 0
                      ? "No matching service found across all providers."
                      : `Found ${servicesForSelection.length} matching service${servicesForSelection.length === 1 ? "" : "s"} across all providers — tap to select:`}
                  </p>
                  {servicesForSelection.length > 0 && (
                    <div className="max-h-60 overflow-y-auto rounded-xl border border-indigo-200 bg-white shadow-sm divide-y divide-slate-100">
                      {servicesForSelection.slice(0, 15).map((svc) => {
                        const rate = getServiceDisplayRate(svc);
                        const isSelected = activeService?._id === svc._id;
                        return (
                          <button
                            key={svc._id}
                            type="button"
                            onClick={() => {
                              setPlatform(svc.platform);
                              if (
                                svc.server === "server1" ||
                                svc.server === "server2" ||
                                svc.server === "server3"
                              ) {
                                setServer(svc.server);
                                setAllServerFilter(null);
                              }
                              setCategoryId("all");
                              setSelectedServiceId(svc._id);
                              setQuantity(String(svc.minQuantity));
                              setAppliedCoupon(null);
                            }}
                            className={`flex w-full items-start justify-between gap-2.5 px-3 py-2.5 text-left transition ${
                              isSelected
                                ? "bg-indigo-50/90"
                                : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-800">
                                  #{svc.providerServiceId || svc.serviceId}
                                </span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                  {svc.platform}
                                </span>
                                {svc.server === "server1" ||
                                svc.server === "server2" ||
                                svc.server === "server3" ? (
                                  <span className="text-[10px] font-medium text-slate-500">
                                    {svc.server === "server1"
                                      ? "Server 1"
                                      : svc.server === "server2"
                                      ? "Server 2"
                                      : "Server 3"}
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-1 text-xs font-semibold leading-snug text-slate-900 line-clamp-2">
                                {svc.name}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="font-mono text-xs font-bold text-indigo-700">
                                {formatPrice(rate.price)}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {rate.shortLabel}
                              </div>
                              {isSelected && (
                                <div className="mt-0.5 text-[10px] font-bold text-emerald-700">
                                  Selected ✓
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                1. Choose Social Platform
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handlePlatformChange("All")}
                  className={`w-full rounded-xl px-2 py-2.5 text-center text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                    platform === "All"
                      ? "gradient-primary text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300 hover:bg-white"
                  }`}
                >
                  All
                </button>
                {SUPPORTED_PLATFORMS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePlatformChange(p)}
                    className={`w-full truncate rounded-xl px-2 py-2.5 text-center text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                      platform === p
                        ? "gradient-primary text-white shadow-sm"
                        : "border border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300 hover:bg-white"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {showServerSelector && (
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:mb-2 sm:text-xs">
                  Choose Server
                </label>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {(
                    [
                      { key: "server1", label: "Server 1", has: platformHasServer1 },
                      { key: "server2", label: "Server 2", has: platformHasServer2 },
                      { key: "server3", label: "Server 3", has: platformHasServer3 },
                    ] as const
                  ).map((srv) => (
                    <button
                      key={srv.key}
                      type="button"
                      disabled={!srv.has}
                      onClick={() => handleServerChange(srv.key)}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs ${
                        (platform === "All" ? allServerFilter : server) === srv.key
                          ? "gradient-primary text-white shadow-xs"
                          : srv.has
                          ? "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white"
                          : "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 opacity-60"
                      }`}
                    >
                      {srv.label}
                      {!srv.has ? " (Unavailable)" : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {platform === "Combo Offer" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-950 sm:px-3.5 sm:py-2.5">
                <span>
                  Want automatic Views + Likes matched to your profile&apos;s
                  average views?
                </span>
                <button
                  type="button"
                  onClick={() => setOrderMode("smart_combo")}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-800"
                >
                  <Sparkles className="h-3 w-3" />
                  Use Smart Auto-Combo
                </button>
              </div>
            )}

            {categoriesForPlatform.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 sm:mb-1.5">
                  2. Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    setCategoryId(nextCat);
                    setAppliedCoupon(null);
                    const nextFirst = servicesForPlatformAndServer.find(
                      (s) => nextCat === "all" || s.categoryId?._id === nextCat
                    );
                    if (nextFirst) {
                      setSelectedServiceId(nextFirst._id);
                      setQuantity(String(nextFirst.minQuantity));
                    }
                  }}
                  className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white sm:px-3.5 sm:py-2.5 sm:text-sm"
                >
                  <option value="all">
                  {platform === "All" ? "All Categories" : `All ${platform} Categories`}
                </option>
                  {categoriesForPlatform.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                3. Select Service
              </label>
              <select
                required
                value={activeService ? activeService._id : ""}
                onChange={(e) => handleServiceChange(e.target.value)}
                className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              >
                {servicesForSelection.length === 0 ? (
                  <option value="">No active services in this category</option>
                ) : (
                    servicesForSelection.map((svc) => {
                      const rate = getServiceDisplayRate(svc);
                      const displayRate = rate.isFixedPackage
                        ? `${formatPrice(rate.price)} ${rate.shortLabel}`
                        : `${formatPrice(rate.price)}${rate.shortLabel}`;
                      return (
                        <option key={svc._id} value={svc._id}>
                          #{svc.providerServiceId || svc.serviceId} {svc.name} ({displayRate})
                        </option>
                      );
                    })
                )}
              </select>
            </div>

            {activeService?.description && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-xs text-slate-700">
                <div className="font-extrabold text-indigo-950">
                  Package / Service Details
                </div>
                <p className="mt-1 leading-relaxed text-slate-700">
                  {activeService.description}
                </p>
              </div>
            )}

            {activeService?.averageTime && (
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <span>Average Time</span>
                  <AlertCircle
                    className="h-3.5 w-3.5 text-indigo-700"
                    aria-hidden="true"
                  />
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-100/90 px-4 py-3 text-sm font-medium text-slate-800">
                  {activeService.averageTime}
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700">
                  4. Target Social Media{" "}
                  {linkCount > 1 ? `Links (${linkCount})` : "Link"}
                </label>
                <button
                  type="button"
                  onClick={handleAddLink}
                  disabled={links.length >= 25}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Link ({links.length}/25)
                </button>
              </div>

              <div className="space-y-2">
                {links.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      {links.length > 1 && (
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-700">
                          #{idx + 1}
                        </span>
                      )}
                      <input
                        type="text"
                        required
                        value={item}
                        onFocus={() => tryAutoPasteLink(idx, true)}
                        onChange={(e) => handleUpdateLink(idx, e.target.value)}
                        placeholder="https://instagram.com/yourprofile or post URL"
                        className={`w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:bg-white ${
                          links.length > 1 ? "pl-11" : "pl-3.5"
                        }`}
                      />
                    </div>
                    {links.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLink(idx)}
                        title={`Remove link #${idx + 1}`}
                        aria-label={`Remove link #${idx + 1}`}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handlePasteLink(idx)}
                      title="Paste from clipboard"
                      aria-label="Paste from clipboard"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={!clipboardSupported}
                    >
                      <Clipboard className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {linkCount > 1
                  ? "Ensure every target account/post is public. Click + Add Link to add more links and place them all together."
                  : "Ensure the target account/post is public before ordering."}
              </p>
            </div>

            {isCustomComments ? (
              <div className="space-y-3">
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700">
                      5. Add Custom Comments ({cleanedCommentLines.length} added)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleBulkComments}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
                      >
                        {bulkCommentsMode ? "Row Inputs" : "Bulk Paste"}
                      </button>
                      {!bulkCommentsMode && (
                        <button
                          type="button"
                          onClick={handleAddComment}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Comment
                        </button>
                      )}
                    </div>
                  </div>

                  {bulkCommentsMode ? (
                    <textarea
                      rows={6}
                      value={commentsList.join("\n")}
                      onChange={(e) => {
                        setCommentsList(e.target.value.split(/\r?\n/));
                        setAppliedCoupon(null);
                      }}
                      placeholder={"Nice post!\nLove this reel ❤️\nAmazing content 🔥"}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                      {commentsList.map((commentText, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div className="relative flex-1 min-w-0">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rounded-md bg-fuchsia-100 px-1.5 py-0.5 text-[10px] font-extrabold text-fuchsia-700">
                              #{idx + 1}
                            </span>
                            <input
                              type="text"
                              value={commentText}
                              onChange={(e) =>
                                handleUpdateComment(idx, e.target.value)
                              }
                              placeholder={`Type comment #${idx + 1}...`}
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-3.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                            />
                          </div>
                          {commentsList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveComment(idx)}
                              title={`Remove comment #${idx + 1}`}
                              aria-label={`Remove comment #${idx + 1}`}
                              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span
                      className={
                        activeService &&
                        cleanedCommentLines.length < activeService.minQuantity
                          ? "font-semibold text-amber-700"
                          : "font-semibold text-emerald-700"
                      }
                    >
                      {activeService &&
                      cleanedCommentLines.length < activeService.minQuantity
                        ? `Add ${
                            activeService.minQuantity - cleanedCommentLines.length
                          } more comment(s) (minimum ${
                            activeService.minQuantity
                          } required).`
                        : `${cleanedCommentLines.length} custom comment(s) ready.`}
                    </span>
                    {activeService && (
                      <span className="text-slate-500">
                        Min: {formatNumber(activeService.minQuantity)} · Max:{" "}
                        {formatNumber(activeService.maxQuantity)}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      6. Quantity (Auto-calculated)
                    </label>
                    <span className="text-[11px] text-slate-400">
                      1 comment line = 1 quantity
                    </span>
                  </div>
                  <div className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-bold text-slate-700">
                    {formatNumber(qtyNum)}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    5. Quantity
                  </label>
                  {activeService && (
                    <span className="text-[11px] text-slate-500">
                      Min: {formatNumber(activeService.minQuantity)} · Max:{" "}
                      {formatNumber(activeService.maxQuantity)}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  required
                  min={activeService?.minQuantity || 1}
                  max={activeService?.maxQuantity || 10000000}
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    setAppliedCoupon(null);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            )}

            {/* Coupon */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Coupon Code <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="WELCOME10"
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm uppercase outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={validatingCoupon || !couponCode.trim()}
                  className="shrink-0 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                >
                  {validatingCoupon ? "Checking..." : "Apply"}
                </button>
              </div>
            </div>

            {/* Price Summary */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  Subtotal{linkCount > 1 ? ` (${linkCount} links)` : ""}
                </span>
                <span>{formatPrice(totalSubtotal)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>
                    Coupon ({appliedCoupon.code}
                    {linkCount > 1 ? ` × ${linkCount}` : ""})
                  </span>
                  <span>-{formatPrice(totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>
                  Total Charge{linkCount > 1 ? ` (${linkCount} orders)` : ""}
                </span>
                <span>{formatPrice(finalTotal)}</span>
              </div>
              {isAdmin ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                  <span>Admin Unlimited Mode — No wallet balance deducted</span>
                </div>
              ) : (
                balance < finalTotal && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      Insufficient balance ({formatPrice(balance)})
                    </span>
                    <Link href="/dashboard/add-funds" className="underline shrink-0">
                      Add Funds
                    </Link>
                  </div>
                )
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !activeService}
              className="flex w-full items-center justify-center gap-2 rounded-xl gradient-primary px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 disabled:opacity-60"
            >
              <ShoppingBag className="h-4 w-4" />
              {submitting
                ? "Processing Order..."
                : linkCount > 1
                ? `Confirm ${linkCount} Orders (${formatPrice(finalTotal)})`
                : `Confirm Order (${formatPrice(finalTotal)})`}
            </button>
          </form>

          {/* Service Info Panel */}
          <div className="min-w-0 space-y-4 lg:col-span-5">
            {activeService ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <PlatformBadge platform={activeService.platform} />
                  <StatusBadge status={activeService.status} />
                </div>
                <h2 className="mt-3 break-words text-lg font-extrabold text-slate-900">
                  {activeService.name} <span className="text-[11px] text-slate-400 font-normal ml-1">ID #{activeService.providerServiceId || activeService.serviceId}</span>
                </h2>
                <p className="mt-3 break-words rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
                  {activeService.description || "Direct high-quality delivery."}
                </p>

                <div className="mt-5 grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 text-xs">
                  {(() => {
                    const activeRate = getServiceDisplayRate(activeService);
                    const hasRefill = isServiceRefillEnabled(activeService);
                    return (
                      <>
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                          <div className="text-slate-500">
                            {activeRate.isFixedPackage
                              ? "Package Price"
                              : "Price / 1,000"}
                          </div>
                          <div className="mt-1 text-base font-extrabold text-slate-900">
                            {formatPrice(activeRate.price)}
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                          <div className="text-slate-500">
                            {activeService.averageTime
                              ? "Average Time"
                              : "Est. Delivery"}
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-slate-900">
                            <Clock className="h-3.5 w-3.5 text-indigo-600" />
                            {activeService.averageTime ||
                              activeService.estimatedDelivery}
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                          <div className="text-slate-500">Min – Max Qty</div>
                          <div className="mt-1 font-bold text-slate-900">
                            {formatNumber(activeService.minQuantity)} –{" "}
                            {formatNumber(activeService.maxQuantity)}
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                          <div className="text-slate-500">Refill & Cancel</div>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                hasRefill
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              <RefreshCw className="h-2.5 w-2.5" />
                              {hasRefill
                                ? `${activeService.refillDays || 30}D Refill`
                                : "No Refill"}
                            </span>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                Select a platform and service to inspect specifications.
              </div>
            )}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}

export default function NewOrderPage() {
  return (
    <DashboardShell>
      {({ user, wallet, refreshMe }) => (
        <Suspense
          fallback={
            <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
          }
        >
          <NewOrderInner
            balance={wallet.balance}
            isAdmin={user.role === "admin"}
            refreshMe={refreshMe}
          />
        </Suspense>
      )}
    </DashboardShell>
  );
}
