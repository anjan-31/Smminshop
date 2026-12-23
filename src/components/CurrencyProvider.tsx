"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "AED";

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  flag: string;
  defaultRateFromInr: number;
}

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  { code: "INR", symbol: "₹", label: "Indian Rupee", flag: "🇮🇳", defaultRateFromInr: 1 },
  { code: "USD", symbol: "$", label: "US Dollar", flag: "🇺🇸", defaultRateFromInr: 0.0119 },
  { code: "EUR", symbol: "€", label: "Euro", flag: "🇪🇺", defaultRateFromInr: 0.011 },
  { code: "GBP", symbol: "£", label: "British Pound", flag: "🇬🇧", defaultRateFromInr: 0.0094 },
  { code: "AED", symbol: "د.إ", label: "UAE Dirham", flag: "🇦🇪", defaultRateFromInr: 0.0437 },
];

const STORAGE_KEY = "smmin_currency";

const FALLBACK_RATES: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 0.0119,
  EUR: 0.011,
  GBP: 0.0094,
  AED: 0.0437,
};

interface CurrencyContextValue {
  currency: CurrencyCode;
  meta: CurrencyMeta;
  rates: Record<CurrencyCode, number>;
  setCurrency: (code: CurrencyCode) => void;
  convertFromInr: (amountInr: number) => number;
  formatPrice: (amountInr: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function formatConvertedPrice(
  amountInr: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number>
): string {
  const safeAmount = Number.isFinite(amountInr) ? amountInr : 0;
  const meta =
    SUPPORTED_CURRENCIES.find((c) => c.code === currency) ||
    SUPPORTED_CURRENCIES[0];
  const rate = rates[currency] ?? meta.defaultRateFromInr;
  const converted = safeAmount * rate;

  if (currency === "INR") {
    const abs = Math.abs(converted);
    if (abs > 0 && abs < 0.01) return `₹${converted.toFixed(4)}`;
    if (abs > 0 && abs < 1) return `₹${converted.toFixed(2)}`;
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(converted);
  }

  const abs = Math.abs(converted);
  const decimals = abs > 0 && abs < 0.01 ? 4 : abs > 0 && abs < 1 ? 3 : 2;
  const formatted = converted.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${meta.symbol}${formatted}`;
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("INR");
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(FALLBACK_RATES);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as CurrencyCode | null;
      if (saved && SUPPORTED_CURRENCIES.some((c) => c.code === saved)) {
        setCurrencyState(saved);
      }
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    fetch("https://open.er-api.com/v6/latest/INR", { cache: "force-cache" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.rates) return;
        const r = data.rates as Record<string, number>;
        setRates((prev) => ({
          INR: 1,
          USD: typeof r.USD === "number" && r.USD > 0 ? r.USD : prev.USD,
          EUR: typeof r.EUR === "number" && r.EUR > 0 ? r.EUR : prev.EUR,
          GBP: typeof r.GBP === "number" && r.GBP > 0 ? r.GBP : prev.GBP,
          AED: typeof r.AED === "number" && r.AED > 0 ? r.AED : prev.AED,
        }));
      })
      .catch(() => {
        // Fallback static rates stay active
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore storage errors
    }
  }, []);

  const value = useMemo<CurrencyContextValue>(() => {
    const meta =
      SUPPORTED_CURRENCIES.find((c) => c.code === currency) ||
      SUPPORTED_CURRENCIES[0];
    return {
      currency,
      meta,
      rates,
      setCurrency,
      convertFromInr: (amountInr: number) =>
        (Number.isFinite(amountInr) ? amountInr : 0) * (rates[currency] ?? 1),
      formatPrice: (amountInr: number) =>
        formatConvertedPrice(amountInr, currency, rates),
    };
  }, [currency, rates, setCurrency]);

  return (
    <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "INR",
      meta: SUPPORTED_CURRENCIES[0],
      rates: FALLBACK_RATES,
      setCurrency: () => undefined,
      convertFromInr: (n) => n,
      formatPrice: (n) => formatConvertedPrice(n, "INR", FALLBACK_RATES),
    };
  }
  return ctx;
}
