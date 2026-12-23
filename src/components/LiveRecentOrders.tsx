"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, RefreshCw, X } from "lucide-react";
import { PlatformIcon } from "./PlatformBadge";
import { getAnalyticsConsent, isTrackingConfigured } from "@/lib/analytics";

type Item = {
  id: string;
  firstName: string;
  city: string;
  platform: string;
  service: string;
  quantity?: number;
  status: string;
  createdAt?: string;
};

function subscribeConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("indsmm-consent-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("indsmm-consent-change", callback);
  };
}

function getConsentPending() {
  return isTrackingConfigured() && getAnalyticsConsent() === null;
}

function formatRelativeTime(createdAt?: string, nowMs?: number): string {
  if (!createdAt || !nowMs) return "Recently";
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return "Recent";
}

export function LiveRecentOrders() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const consentBannerOpen = useSyncExternalStore(
    subscribeConsent,
    getConsentPending,
    () => false
  );

  const [items, setItems] = useState<Item[]>([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [dismissedForSession, setDismissedForSession] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const [refreshing, setRefreshing] = useState(false);

  const cancelledRef = useRef(false);

  const loadOrders = useCallback(async () => {
    if (cancelledRef.current) return;
    try {
      const r = await fetch("/api/public/recent-orders", { cache: "no-store" });
      const data = r.ok ? await r.json() : null;
      if (!cancelledRef.current && Array.isArray(data?.items) && data.items.length > 0) {
        setItems(data.items);
        setNowMs(Date.now());
      }
    } catch {}
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  }, [loadOrders]);

  useEffect(() => {
    if (isAdminRoute) return;
    cancelledRef.current = false;

    const initId = setTimeout(loadOrders, 0);
    const pollId = setInterval(loadOrders, 600000);
    return () => {
      cancelledRef.current = true;
      clearTimeout(initId);
      clearInterval(pollId);
    };
  }, [isAdminRoute, loadOrders]);

  useEffect(() => {
    if (isAdminRoute || dismissedForSession || items.length === 0) return;

    let showTimer: ReturnType<typeof setTimeout>;
    let hideTimer: ReturnType<typeof setTimeout>;

    const cycle = () => {
      setNowMs(Date.now());
      setVisible(true);
      const duration = 5500;
      hideTimer = setTimeout(() => setVisible(false), duration);
      const pause = 4500 + Math.floor(Math.random() * 3500);
      showTimer = setTimeout(() => {
        setIndex((i) => (i + 1) % items.length);
        cycle();
      }, duration + pause);
    };

    const initial = setTimeout(cycle, 2500);
    return () => {
      clearTimeout(initial);
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [isAdminRoute, dismissedForSession, items]);

  if (isAdminRoute || dismissedForSession || consentBannerOpen || items.length === 0) {
    return null;
  }

  const item = items[index % items.length];
  const qtyLabel =
    item.quantity && item.quantity > 1
      ? `${item.quantity.toLocaleString("en-IN")} qty`
      : "Bundle";
  const relTime = formatRelativeTime(item.createdAt, nowMs);

  return (
    <div
      className={`fixed left-4 right-4 sm:right-auto sm:left-5 z-40 sm:w-[340px] max-w-[calc(100vw-2rem)] bottom-[calc(4.75rem+env(safe-area-inset-bottom))] sm:bottom-5 transition-all duration-500 ${
        visible
          ? "translate-y-0 opacity-100"
          : "translate-y-4 opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex items-start gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl shadow-slate-900/10 backdrop-blur-md">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50">
          <PlatformIcon platform={item.platform} className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-900">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
              Live Order
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
                aria-label="Refresh orders"
                title={refreshing ? "Refreshing…" : "Refresh orders"}
              >
                <RefreshCw aria-hidden="true" className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              </button>
              <span className="font-semibold text-slate-600">{relTime}</span>
            </span>
          </div>

          <Link href="/services" className="group block">
            <p className="mt-1 break-words text-xs leading-snug text-slate-600">
              <span className="font-bold text-slate-900">{item.firstName}</span>
              {item.city ? ` from ${item.city}` : ""} ordered{" "}
              <span className="font-semibold text-indigo-700 group-hover:underline">
                {item.service}
              </span>
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {(() => {
                const st = String(item.status || "Pending").toLowerCase();
                const style =
                  st.includes("completed")
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                    : st.includes("in progress") || st.includes("processing")
                    ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                    : st.includes("pending")
                    ? "bg-amber-50 text-amber-700 border border-amber-100"
                    : "bg-slate-100 text-slate-600 border border-slate-200";
                const label =
                  st.includes("completed")
                    ? "Delivered"
                    : st.includes("in progress") || st.includes("processing")
                    ? "In Progress"
                    : st.includes("pending")
                    ? "Processing"
                    : item.status;
                return (
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${style}`}>
                    <CheckCircle2 aria-hidden="true" className="h-3 w-3 shrink-0" />
                    {label}
                  </span>
                );
              })()}
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                {qtyLabel}
              </span>
            </div>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => {
            setVisible(false);
            setDismissedForSession(true);
          }}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-800"
          aria-label="Dismiss notification"
          title="Hide order notifications"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
