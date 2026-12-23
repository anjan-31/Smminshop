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
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 z-50 sm:bottom-5 sm:left-5 sm:right-auto sm:max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-indigo-600" />
          Privacy &amp; Analytics Consent
        </div>
        <button
          type="button"
          aria-label="Dismiss privacy banner"
          onClick={() => setAnalyticsConsent("denied")}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-slate-600 hover:text-slate-800"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
        We use optional analytics to measure site performance and conversion
        flows. Review our{" "}
        <Link
          href="/privacy-policy"
          className="font-semibold text-indigo-600 hover:underline"
        >
          Privacy Policy
        </Link>
        .
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAnalyticsConsent("granted")}
          className="min-h-[38px] rounded-xl gradient-primary px-3.5 py-2 text-xs font-bold text-white"
        >
          Accept Analytics
        </button>
        <button
          type="button"
          onClick={() => setAnalyticsConsent("denied")}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          Essential Only
        </button>
      </div>
    </div>
  );
}
