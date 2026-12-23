"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Globe } from "lucide-react";
import {
  SUPPORTED_CURRENCIES,
  useCurrency,
  type CurrencyCode,
} from "./CurrencyProvider";

export function CurrencySwitcher({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { currency, meta, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleSelect(code: CurrencyCode) {
    setCurrency(code);
    setOpen(false);
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Change display currency"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#191629] text-[#F8FAFC] transition hover:border-[#8B5CF6]/60 ${
          compact
            ? "px-2.5 py-1.5 text-[11px] font-semibold"
            : "px-3 py-1.5 text-xs font-semibold"
        }`}
      >
        <Globe className="h-3.5 w-3.5 text-[#A78BFA] shrink-0" />
        <span>
          {meta.symbol} {currency}
        </span>
        <ChevronDown
          className={`h-3 w-3 text-[#A1A1BC] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-44 overflow-hidden rounded-2xl border border-[#A78BFA]/20 bg-[#191629] p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.8)] z-50"
        >
          {SUPPORTED_CURRENCIES.map((item) => {
            const active = item.code === currency;
            return (
              <button
                key={item.code}
                type="button"
                role="menuitem"
                onClick={() => handleSelect(item.code)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                  active
                    ? "bg-[#8B5CF6]/20 font-semibold text-[#F8FAFC]"
                    : "text-[#B4B2CC] hover:bg-white/[0.06] hover:text-[#F8FAFC]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true">{item.flag}</span>
                  <span>{item.code}</span>
                </span>
                <span className="font-mono text-[11px] text-[#A78BFA]">
                  {item.symbol}
                </span>
              </button>
            );
          })}
          <p className="border-t border-white/[0.06] px-2.5 pt-1.5 pb-1 text-[10px] text-[#7F7C99]">
            Payments processed in INR
          </p>
        </div>
      )}
    </div>
  );
}
