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

    const initId = setTimeout(loadOrders, 4000);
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
      className={`fixed left-3 z-40 w-[235px] max-w-[calc(100vw-5.5rem)] bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:left-5 sm:bottom-5 sm:w-[270px] transition-all duration-500 ${
        visible
          ? "translate-y-0 opacity-100"
          : "translate-y-4 opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex items-center gap-2 rounded-xl border border-[#A78BFA]/20 bg-[#191629]/92 px-2.5 py-2 shadow-[0_14px_30px_-12px_rgba(0,0,0,0.75)] backdrop-blur-xl">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#100D1C]">
          <PlatformIcon platform={item.platform} className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-[#F8FAFC]">
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981] animate-pulse" aria-hidden="true" />
              Live
            </span>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[9px] font-medium text-[#A1A1BC]">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex h-5 w-5 items-center justify-center rounded p-0.5 text-[#A1A1BC] hover:bg-white/[0.06] hover:text-[#F8FAFC] disabled:opacity-50"
                aria-label="Refresh orders"
                title={refreshing ? "Refreshing…" : "Refresh orders"}
              >
                <RefreshCw aria-hidden="true" className={`h-2.5 w-2.5 ${refreshing ? "animate-spin" : ""}`} />
              </button>
              {relTime}
            </span>
          </div>

          <Link href="/services" className="group block">
            <p className="mt-0.5 truncate text-[10px] leading-tight text-[#B4B2CC]">
              <span className="font-semibold text-[#F8FAFC]">{item.firstName}</span>{" "}
              ordered{" "}
              <span className="font-medium text-[#A78BFA] group-hover:underline">
                {item.service}
              </span>
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 text-[9px]">
              <span className="inline-flex items-center gap-0.5 font-semibold text-[#34D399]">
                <CheckCircle2 aria-hidden="true" className="h-2.5 w-2.5 shrink-0" />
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
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded p-0.5 text-[#A1A1BC] hover:bg-white/[0.06] hover:text-[#F8FAFC]"
          aria-label="Dismiss notification"
          title="Hide order notifications"
        >
          <X aria-hidden="true" className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
