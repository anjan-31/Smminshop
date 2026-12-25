"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ShieldCheck, X } from "lucide-react";
import {
  getAnalyticsConsent,
  isTrackingConfigured,
  setAnalyticsConsent,
} from "@/lib/analytics";

function subscribeConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("indsmm-consent-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("indsmm-consent-change", callback);
  };
}

function getClientBannerVisible() {
  return isTrackingConfigured() && getAnalyticsConsent() === null;
}

function getServerBannerVisible() {
  return false;
}

export function ConsentBanner() {
  const visible = useSyncExternalStore(
    subscribeConsent,
    getClientBannerVisible,
    getServerBannerVisible
  );

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Analytics privacy preferences"
      className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-50 sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-md rounded-2xl border border-[#A78BFA]/25 bg-[#191629]/95 px-3 py-2.5 text-[#F8FAFC] shadow-[0_14px_35px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-[11px] leading-tight text-[#C4C2D8]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span className="truncate sm:whitespace-normal">
            We use optional cookies for analytics.{" "}
            <Link
              href="/privacy-policy"
              className="font-semibold text-[#A78BFA] hover:underline"
            >
              Privacy
            </Link>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAnalyticsConsent("granted")}
            className="rounded-lg bg-[#8B5CF6] px-2.5 py-1 text-[11px] font-semibold text-[#F8FAFC] transition hover:bg-[#7C3AED]"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => setAnalyticsConsent("denied")}
            className="rounded-lg border border-white/[0.14] px-2 py-1 text-[11px] font-medium text-[#C4C2D8] transition hover:bg-white/[0.06]"
          >
            Skip
          </button>
          <button
            type="button"
            aria-label="Dismiss privacy banner"
            onClick={() => setAnalyticsConsent("denied")}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#A8A6C2] hover:bg-white/[0.06] hover:text-[#F8FAFC]"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
