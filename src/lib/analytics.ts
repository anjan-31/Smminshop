export type AnalyticsConsentState = "granted" | "denied";

const CONSENT_STORAGE_KEY = "indsmm_analytics_consent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function getAnalyticsConsent(): AnalyticsConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === "granted" || val === "denied") return val;
    return null;
  } catch {
    return null;
  }
}

export function setAnalyticsConsent(state: AnalyticsConsentState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, state);
    window.dispatchEvent(new Event("indsmm-consent-change"));
  } catch {
    // ignore storage restriction
  }

  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      ad_storage: state,
      ad_user_data: state,
      ad_personalization: state,
      analytics_storage: state,
    });
  }
  if (typeof window.fbq === "function") {
    window.fbq("consent", state === "granted" ? "grant" : "revoke");
  }
}

export const DEFAULT_GTM_ID = "GTM-WZ3CCDZQ";

export function getConfiguredGtmId(): string {
  return process.env.NEXT_PUBLIC_GTM_ID?.trim() || DEFAULT_GTM_ID;
}

export function isTrackingConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ||
      getConfiguredGtmId() ||
      process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim()
  );
}

const META_STANDARD_EVENTS: Record<string, string> = {
  page_view: "PageView",
  sign_up: "CompleteRegistration",
  begin_checkout: "InitiateCheckout",
  purchase: "Purchase",
  order_placed: "Purchase",
};

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  if (typeof window === "undefined") return;
  if (getAnalyticsConsent() === "denied") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params || {});
  }

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({ event: eventName, ...(params || {}) });
  }

  if (typeof window.fbq === "function") {
    const fbEvent = META_STANDARD_EVENTS[eventName];
    if (fbEvent) {
      window.fbq("track", fbEvent, params || {});
    } else {
      window.fbq("trackCustom", eventName, params || {});
    }
  }
}
