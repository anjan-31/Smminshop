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

export type CurrencyCode = string;

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  flag: string;
  defaultRateFromInr: number;
}

const POPULAR_ORDER = [
  "INR", "USD", "EUR", "GBP", "AED", "SAR", "BDT", "PKR", "NPR", "LKR",
  "CAD", "AUD", "SGD", "MYR", "IDR", "PHP", "THB", "JPY", "KRW", "CNY",
  "TRY", "BRL", "MXN", "NGN", "KES", "ZAR", "EGP", "QAR", "KWD", "OMR",
  "BHD", "RUB", "UAH", "PLN", "CHF", "SEK", "NOK", "DKK", "NZD", "HKD",
  "TWD", "VND",
];

// Comprehensive ISO-4217 world currencies list
export const WORLD_CURRENCIES: CurrencyMeta[] = [
  { code: "INR", symbol: "₹", label: "Indian Rupee", flag: "🇮🇳", defaultRateFromInr: 1 },
  { code: "USD", symbol: "$", label: "US Dollar", flag: "🇺🇸", defaultRateFromInr: 0.0119 },
  { code: "EUR", symbol: "€", label: "Euro", flag: "🇪🇺", defaultRateFromInr: 0.011 },
  { code: "GBP", symbol: "£", label: "British Pound", flag: "🇬🇧", defaultRateFromInr: 0.0094 },
  { code: "AED", symbol: "د.إ", label: "UAE Dirham", flag: "🇦🇪", defaultRateFromInr: 0.0437 },
  { code: "SAR", symbol: "﷼", label: "Saudi Riyal", flag: "🇸🇦", defaultRateFromInr: 0.0446 },
  { code: "BDT", symbol: "৳", label: "Bangladeshi Taka", flag: "🇧🇩", defaultRateFromInr: 1.42 },
  { code: "PKR", symbol: "₨", label: "Pakistani Rupee", flag: "🇵🇰", defaultRateFromInr: 3.31 },
  { code: "NPR", symbol: "रू", label: "Nepalese Rupee", flag: "🇳🇵", defaultRateFromInr: 1.6 },
  { code: "LKR", symbol: "Rs", label: "Sri Lankan Rupee", flag: "🇱🇰", defaultRateFromInr: 3.55 },
  { code: "CAD", symbol: "C$", label: "Canadian Dollar", flag: "🇨🇦", defaultRateFromInr: 0.0165 },
  { code: "AUD", symbol: "A$", label: "Australian Dollar", flag: "🇦🇺", defaultRateFromInr: 0.0182 },
  { code: "SGD", symbol: "S$", label: "Singapore Dollar", flag: "🇸🇬", defaultRateFromInr: 0.0159 },
  { code: "MYR", symbol: "RM", label: "Malaysian Ringgit", flag: "🇲🇾", defaultRateFromInr: 0.0528 },
  { code: "IDR", symbol: "Rp", label: "Indonesian Rupiah", flag: "🇮🇩", defaultRateFromInr: 188 },
  { code: "PHP", symbol: "₱", label: "Philippine Peso", flag: "🇵🇭", defaultRateFromInr: 0.69 },
  { code: "THB", symbol: "฿", label: "Thai Baht", flag: "🇹🇭", defaultRateFromInr: 0.41 },
  { code: "JPY", symbol: "¥", label: "Japanese Yen", flag: "🇯🇵", defaultRateFromInr: 1.82 },
  { code: "KRW", symbol: "₩", label: "South Korean Won", flag: "🇰🇷", defaultRateFromInr: 16.5 },
  { code: "CNY", symbol: "¥", label: "Chinese Yuan", flag: "🇨🇳", defaultRateFromInr: 0.086 },
  { code: "TRY", symbol: "₺", label: "Turkish Lira", flag: "🇹🇷", defaultRateFromInr: 0.41 },
  { code: "BRL", symbol: "R$", label: "Brazilian Real", flag: "🇧🇷", defaultRateFromInr: 0.068 },
  { code: "MXN", symbol: "MX$", label: "Mexican Peso", flag: "🇲🇽", defaultRateFromInr: 0.24 },
  { code: "NGN", symbol: "₦", label: "Nigerian Naira", flag: "🇳🇬", defaultRateFromInr: 19.5 },
  { code: "KES", symbol: "KSh", label: "Kenyan Shilling", flag: "🇰🇪", defaultRateFromInr: 1.54 },
  { code: "ZAR", symbol: "R", label: "South African Rand", flag: "🇿🇦", defaultRateFromInr: 0.21 },
  { code: "EGP", symbol: "E£", label: "Egyptian Pound", flag: "🇪🇬", defaultRateFromInr: 0.59 },
  { code: "QAR", symbol: "QR", label: "Qatari Riyal", flag: "🇶🇦", defaultRateFromInr: 0.0433 },
  { code: "KWD", symbol: "KD", label: "Kuwaiti Dinar", flag: "🇰🇼", defaultRateFromInr: 0.00365 },
  { code: "OMR", symbol: "OMR", label: "Omani Rial", flag: "🇴🇲", defaultRateFromInr: 0.00458 },
  { code: "BHD", symbol: "BD", label: "Bahraini Dinar", flag: "🇧🇭", defaultRateFromInr: 0.00449 },
  { code: "RUB", symbol: "₽", label: "Russian Ruble", flag: "🇷🇺", defaultRateFromInr: 1.15 },
  { code: "UAH", symbol: "₴", label: "Ukrainian Hryvnia", flag: "🇺🇦", defaultRateFromInr: 0.49 },
  { code: "PLN", symbol: "zł", label: "Polish Zloty", flag: "🇵🇱", defaultRateFromInr: 0.047 },
  { code: "CHF", symbol: "CHF", label: "Swiss Franc", flag: "🇨🇭", defaultRateFromInr: 0.0104 },
  { code: "SEK", symbol: "kr", label: "Swedish Krona", flag: "🇸🇪", defaultRateFromInr: 0.127 },
  { code: "NOK", symbol: "kr", label: "Norwegian Krone", flag: "🇳🇴", defaultRateFromInr: 0.13 },
  { code: "DKK", symbol: "kr", label: "Danish Krone", flag: "🇩🇰", defaultRateFromInr: 0.082 },
  { code: "NZD", symbol: "NZ$", label: "New Zealand Dollar", flag: "🇳🇿", defaultRateFromInr: 0.02 },
  { code: "HKD", symbol: "HK$", label: "Hong Kong Dollar", flag: "🇭🇰", defaultRateFromInr: 0.092 },
  { code: "TWD", symbol: "NT$", label: "Taiwan Dollar", flag: "🇹🇼", defaultRateFromInr: 0.38 },
  { code: "VND", symbol: "₫", label: "Vietnamese Dong", flag: "🇻🇳", defaultRateFromInr: 300 },
  { code: "AFN", symbol: "؋", label: "Afghan Afghani", flag: "🇦🇫", defaultRateFromInr: 0.8 },
  { code: "ALL", symbol: "L", label: "Albanian Lek", flag: "🇦🇱", defaultRateFromInr: 1.09 },
  { code: "DZD", symbol: "DA", label: "Algerian Dinar", flag: "🇩🇿", defaultRateFromInr: 1.59 },
  { code: "ARS", symbol: "$", label: "Argentine Peso", flag: "🇦🇷", defaultRateFromInr: 11.8 },
  { code: "AMD", symbol: "֏", label: "Armenian Dram", flag: "🇦🇲", defaultRateFromInr: 4.6 },
  { code: "AZN", symbol: "₼", label: "Azerbaijani Manat", flag: "🇦🇿", defaultRateFromInr: 0.02 },
  { code: "BGN", symbol: "лв", label: "Bulgarian Lev", flag: "🇧🇬", defaultRateFromInr: 0.021 },
  { code: "CLP", symbol: "$", label: "Chilean Peso", flag: "🇨🇱", defaultRateFromInr: 11.4 },
  { code: "COP", symbol: "$", label: "Colombian Peso", flag: "🇨🇴", defaultRateFromInr: 51 },
  { code: "CRC", symbol: "₡", label: "Costa Rican Colon", flag: "🇨🇷", defaultRateFromInr: 6.1 },
  { code: "CZK", symbol: "Kč", label: "Czech Koruna", flag: "🇨🇿", defaultRateFromInr: 0.28 },
  { code: "DOP", symbol: "RD$", label: "Dominican Peso", flag: "🇩🇴", defaultRateFromInr: 0.72 },
  { code: "ETB", symbol: "Br", label: "Ethiopian Birr", flag: "🇪🇹", defaultRateFromInr: 1.45 },
  { code: "GEL", symbol: "₾", label: "Georgian Lari", flag: "🇬🇪", defaultRateFromInr: 0.032 },
  { code: "GHS", symbol: "₵", label: "Ghanaian Cedi", flag: "🇬🇭", defaultRateFromInr: 0.18 },
  { code: "GTQ", symbol: "Q", label: "Guatemalan Quetzal", flag: "🇬🇹", defaultRateFromInr: 0.092 },
  { code: "HUF", symbol: "Ft", label: "Hungarian Forint", flag: "🇭🇺", defaultRateFromInr: 4.5 },
  { code: "ISK", symbol: "kr", label: "Icelandic Krona", flag: "🇮🇸", defaultRateFromInr: 1.64 },
  { code: "IQD", symbol: "IQD", label: "Iraqi Dinar", flag: "🇮🇶", defaultRateFromInr: 15.6 },
  { code: "ILS", symbol: "₪", label: "Israeli Shekel", flag: "🇮🇱", defaultRateFromInr: 0.044 },
  { code: "JMD", symbol: "J$", label: "Jamaican Dollar", flag: "🇯🇲", defaultRateFromInr: 1.87 },
  { code: "JOD", symbol: "JD", label: "Jordanian Dinar", flag: "🇯🇴", defaultRateFromInr: 0.0084 },
  { code: "KZT", symbol: "₸", label: "Kazakhstani Tenge", flag: "🇰🇿", defaultRateFromInr: 5.9 },
  { code: "KHR", symbol: "៛", label: "Cambodian Riel", flag: "🇰🇭", defaultRateFromInr: 48 },
  { code: "LAK", symbol: "₭", label: "Lao Kip", flag: "🇱🇦", defaultRateFromInr: 260 },
  { code: "LBP", symbol: "L£", label: "Lebanese Pound", flag: "🇱🇧", defaultRateFromInr: 1065 },
  { code: "LYD", symbol: "LD", label: "Libyan Dinar", flag: "🇱🇾", defaultRateFromInr: 0.058 },
  { code: "MAD", symbol: "MAD", label: "Moroccan Dirham", flag: "🇲🇦", defaultRateFromInr: 0.118 },
  { code: "MMK", symbol: "K", label: "Myanmar Kyat", flag: "🇲🇲", defaultRateFromInr: 25 },
  { code: "MNT", symbol: "₮", label: "Mongolian Tugrik", flag: "🇲🇳", defaultRateFromInr: 40 },
  { code: "MUR", symbol: "Rs", label: "Mauritian Rupee", flag: "🇲🇺", defaultRateFromInr: 0.55 },
  { code: "MVR", symbol: "Rf", label: "Maldivian Rufiyaa", flag: "🇲🇻", defaultRateFromInr: 0.18 },
  { code: "PEN", symbol: "S/", label: "Peruvian Sol", flag: "🇵🇪", defaultRateFromInr: 0.045 },
  { code: "RON", symbol: "lei", label: "Romanian Leu", flag: "🇷🇴", defaultRateFromInr: 0.055 },
  { code: "RSD", symbol: "дин", label: "Serbian Dinar", flag: "🇷🇸", defaultRateFromInr: 1.29 },
  { code: "TND", symbol: "DT", label: "Tunisian Dinar", flag: "🇹🇳", defaultRateFromInr: 0.037 },
  { code: "TZS", symbol: "TSh", label: "Tanzanian Shilling", flag: "🇹🇿", defaultRateFromInr: 31 },
  { code: "UGX", symbol: "USh", label: "Ugandan Shilling", flag: "🇺🇬", defaultRateFromInr: 44 },
  { code: "UYU", symbol: "$U", label: "Uruguayan Peso", flag: "🇺🇾", defaultRateFromInr: 0.5 },
  { code: "UZS", symbol: "soʻm", label: "Uzbekistani Som", flag: "🇺🇿", defaultRateFromInr: 152 },
  { code: "XAF", symbol: "FCFA", label: "Central African CFA", flag: "🇨🇲", defaultRateFromInr: 7.2 },
  { code: "XOF", symbol: "CFA", label: "West African CFA", flag: "🇸🇳", defaultRateFromInr: 7.2 },
  { code: "ZMW", symbol: "ZK", label: "Zambian Kwacha", flag: "🇿🇲", defaultRateFromInr: 0.32 },
  { code: "BTN", symbol: "Nu.", label: "Bhutanese Ngultrum", flag: "🇧🇹", defaultRateFromInr: 1 },
  { code: "BND", symbol: "B$", label: "Brunei Dollar", flag: "🇧🇳", defaultRateFromInr: 0.016 },
  { code: "BAM", symbol: "KM", label: "Bosnia Mark", flag: "🇧🇦", defaultRateFromInr: 0.021 },
  { code: "BYN", symbol: "Br", label: "Belarusian Ruble", flag: "🇧🇾", defaultRateFromInr: 0.039 },
  { code: "BOB", symbol: "Bs", label: "Bolivian Boliviano", flag: "🇧🇴", defaultRateFromInr: 0.082 },
  { code: "BWP", symbol: "P", label: "Botswana Pula", flag: "🇧🇼", defaultRateFromInr: 0.16 },
  { code: "MOP", symbol: "MOP$", label: "Macanese Pataca", flag: "🇲🇴", defaultRateFromInr: 0.095 },
  { code: "MKD", symbol: "ден", label: "Macedonian Denar", flag: "🇲🇰", defaultRateFromInr: 0.68 },
  { code: "MDL", symbol: "L", label: "Moldovan Leu", flag: "🇲🇩", defaultRateFromInr: 0.21 },
  { code: "NAD", symbol: "N$", label: "Namibian Dollar", flag: "🇳🇦", defaultRateFromInr: 0.21 },
  { code: "PAB", symbol: "B/.", label: "Panamanian Balboa", flag: "🇵🇦", defaultRateFromInr: 0.0119 },
  { code: "PYG", symbol: "₲", label: "Paraguayan Guarani", flag: "🇵🇾", defaultRateFromInr: 92 },
  { code: "RWF", symbol: "RF", label: "Rwandan Franc", flag: "🇷🇼", defaultRateFromInr: 16.5 },
  { code: "SDG", symbol: "SDG", label: "Sudanese Pound", flag: "🇸🇩", defaultRateFromInr: 7.1 },
  { code: "SYP", symbol: "£S", label: "Syrian Pound", flag: "🇸🇾", defaultRateFromInr: 155 },
  { code: "TJS", symbol: "SM", label: "Tajikistani Somoni", flag: "🇹🇯", defaultRateFromInr: 0.13 },
  { code: "TTD", symbol: "TT$", label: "Trinidad Dollar", flag: "🇹🇹", defaultRateFromInr: 0.081 },
  { code: "VES", symbol: "Bs.S", label: "Venezuelan Bolivar", flag: "🇻🇪", defaultRateFromInr: 0.55 },
  { code: "YER", symbol: "﷼", label: "Yemeni Rial", flag: "🇾🇪", defaultRateFromInr: 2.98 },
  { code: "AOA", symbol: "Kz", label: "Angolan Kwanza", flag: "🇦🇴", defaultRateFromInr: 10.9 },
  { code: "BBD", symbol: "Bds$", label: "Barbadian Dollar", flag: "🇧🇧", defaultRateFromInr: 0.024 },
  { code: "BMD", symbol: "$", label: "Bermudian Dollar", flag: "🇧🇲", defaultRateFromInr: 0.0119 },
  { code: "BSD", symbol: "B$", label: "Bahamian Dollar", flag: "🇧🇸", defaultRateFromInr: 0.0119 },
  { code: "BZD", symbol: "BZ$", label: "Belize Dollar", flag: "🇧🇿", defaultRateFromInr: 0.024 },
  { code: "FJD", symbol: "FJ$", label: "Fijian Dollar", flag: "🇫🇯", defaultRateFromInr: 0.027 },
  { code: "GMD", symbol: "D", label: "Gambian Dalasi", flag: "🇬🇲", defaultRateFromInr: 0.84 },
  { code: "GYD", symbol: "G$", label: "Guyanese Dollar", flag: "🇬🇾", defaultRateFromInr: 2.49 },
  { code: "HNL", symbol: "L", label: "Honduran Lempira", flag: "🇭🇳", defaultRateFromInr: 0.3 },
  { code: "HTG", symbol: "G", label: "Haitian Gourde", flag: "🇭🇹", defaultRateFromInr: 1.56 },
  { code: "KGS", symbol: "с", label: "Kyrgyzstani Som", flag: "🇰🇬", defaultRateFromInr: 1.02 },
  { code: "KYD", symbol: "CI$", label: "Cayman Islands Dollar", flag: "🇰🇾", defaultRateFromInr: 0.0099 },
  { code: "MGA", symbol: "Ar", label: "Malagasy Ariary", flag: "🇲🇬", defaultRateFromInr: 55 },
  { code: "MWK", symbol: "MK", label: "Malawian Kwacha", flag: "🇲🇼", defaultRateFromInr: 20.6 },
  { code: "MZN", symbol: "MT", label: "Mozambican Metical", flag: "🇲🇿", defaultRateFromInr: 0.76 },
  { code: "NIO", symbol: "C$", label: "Nicaraguan Cordoba", flag: "🇳🇮", defaultRateFromInr: 0.44 },
  { code: "PGK", symbol: "K", label: "Papua New Guinean Kina", flag: "🇵🇬", defaultRateFromInr: 0.047 },
  { code: "SCR", symbol: "SR", label: "Seychellois Rupee", flag: "🇸🇨", defaultRateFromInr: 0.16 },
  { code: "SOS", symbol: "Sh", label: "Somali Shilling", flag: "🇸🇴", defaultRateFromInr: 6.8 },
  { code: "SRD", symbol: "$", label: "Surinamese Dollar", flag: "🇸🇷", defaultRateFromInr: 0.41 },
  { code: "SZL", symbol: "E", label: "Swazi Lilangeni", flag: "🇸🇿", defaultRateFromInr: 0.21 },
  { code: "TMT", symbol: "T", label: "Turkmenistani Manat", flag: "🇹🇲", defaultRateFromInr: 0.042 },
  { code: "TOP", symbol: "T$", label: "Tongan Paanga", flag: "🇹🇴", defaultRateFromInr: 0.028 },
  { code: "WST", symbol: "WS$", label: "Samoan Tala", flag: "🇼🇸", defaultRateFromInr: 0.032 },
  { code: "XCD", symbol: "EC$", label: "East Caribbean Dollar", flag: "🇦🇬", defaultRateFromInr: 0.032 },
];

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = WORLD_CURRENCIES;

const CURRENCY_MAP = new Map<string, CurrencyMeta>(
  WORLD_CURRENCIES.map((c) => [c.code, c])
);

const FALLBACK_RATES: Record<string, number> = Object.fromEntries(
  WORLD_CURRENCIES.map((c) => [c.code, c.defaultRateFromInr])
);

const STORAGE_KEY = "smmin_currency";

function getCurrencyMeta(code: string): CurrencyMeta {
  return (
    CURRENCY_MAP.get(code) || {
      code,
      symbol: code,
      label: code,
      flag: "🌐",
      defaultRateFromInr: 1,
    }
  );
}

interface CurrencyContextValue {
  currency: CurrencyCode;
  meta: CurrencyMeta;
  currencies: CurrencyMeta[];
  rates: Record<string, number>;
  setCurrency: (code: CurrencyCode) => void;
  convertFromInr: (amountInr: number) => number;
  formatPrice: (amountInr: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function formatConvertedPrice(
  amountInr: number,
  currency: CurrencyCode,
  rates: Record<string, number>
): string {
  const safeAmount = Number.isFinite(amountInr) ? amountInr : 0;
  const meta = getCurrencyMeta(currency);
  const rate = rates[currency] ?? meta.defaultRateFromInr ?? 1;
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
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)?.trim().toUpperCase();
      if (saved && /^[A-Z]{3}$/.test(saved)) {
        setCurrencyState(saved);
      }
    } catch {
      // ignore storage errors
    }

    // Defer live FX fetch so it never competes with initial LCP/TBT
    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetch("https://open.er-api.com/v6/latest/INR", { cache: "force-cache" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (cancelled || !data?.rates || typeof data.rates !== "object") return;
          const merged: Record<string, number> = { ...FALLBACK_RATES, INR: 1 };
          for (const [code, val] of Object.entries(data.rates)) {
            if (typeof val === "number" && Number.isFinite(val) && val > 0) {
              merged[code.toUpperCase()] = val;
            }
          }
          setRates(merged);
        })
        .catch(() => {
          // Fallback static rates stay active
        });
    }, 3500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    const clean = code.trim().toUpperCase();
    setCurrencyState(clean);
    try {
      window.localStorage.setItem(STORAGE_KEY, clean);
    } catch {
      // ignore storage errors
    }
  }, []);

  const currencies = useMemo<CurrencyMeta[]>(() => {
    const byCode = new Map<string, CurrencyMeta>();
    for (const c of WORLD_CURRENCIES) byCode.set(c.code, c);
    // Include any extra live ISO-4217 currency returned by the FX API
    for (const code of Object.keys(rates)) {
      if (!byCode.has(code) && /^[A-Z]{3}$/.test(code)) {
        byCode.set(code, {
          code,
          symbol: code,
          label: code,
          flag: "🌐",
          defaultRateFromInr: rates[code],
        });
      }
    }
    const popularSet = new Set(POPULAR_ORDER);
    const popular = POPULAR_ORDER.map((c) => byCode.get(c)).filter(
      (c): c is CurrencyMeta => Boolean(c)
    );
    const rest = Array.from(byCode.values())
      .filter((c) => !popularSet.has(c.code))
      .sort((a, b) => a.code.localeCompare(b.code));
    return [...popular, ...rest];
  }, [rates]);

  const value = useMemo<CurrencyContextValue>(() => {
    const meta = getCurrencyMeta(currency);
    return {
      currency,
      meta,
      currencies,
      rates,
      setCurrency,
      convertFromInr: (amountInr: number) =>
        (Number.isFinite(amountInr) ? amountInr : 0) * (rates[currency] ?? meta.defaultRateFromInr ?? 1),
      formatPrice: (amountInr: number) =>
        formatConvertedPrice(amountInr, currency, rates),
    };
  }, [currency, currencies, rates, setCurrency]);

  return (
    <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "INR",
      meta: WORLD_CURRENCIES[0],
      currencies: WORLD_CURRENCIES,
      rates: FALLBACK_RATES,
      setCurrency: () => undefined,
      convertFromInr: (n) => n,
      formatPrice: (n) => formatConvertedPrice(n, "INR", FALLBACK_RATES),
    };
  }
  return ctx;
}
