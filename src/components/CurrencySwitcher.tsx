"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Globe, Search } from "lucide-react";
import { useCurrency, type CurrencyCode } from "./CurrencyProvider";

export function CurrencySwitcher({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { currency, meta, currencies, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return currencies;
    return currencies.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.symbol.toLowerCase().includes(q)
    );
  }, [currencies, search]);

  function handleSelect(code: CurrencyCode) {
    setCurrency(code);
    setOpen(false);
    setSearch("");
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
          className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#A78BFA]/20 bg-[#191629] p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.85)] z-50"
        >
          <div className="relative p-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A8A6C2]" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search currency (USD, BDT...)"
              aria-label="Search currency"
              className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-8 pr-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder-[#A8A6C2]/70 outline-none focus:border-[#8B5CF6]"
            />
          </div>

          <div className="mt-1 max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
            {filtered.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-[#A8A6C2]">
                No currency found
              </p>
            ) : (
              filtered.map((item) => {
                const active = item.code === currency;
                return (
                  <button
                    key={item.code}
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelect(item.code)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                      active
                        ? "bg-[#8B5CF6]/20 font-semibold text-[#F8FAFC]"
                        : "text-[#C4C2D8] hover:bg-white/[0.06] hover:text-[#F8FAFC]"
                    }`}
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <span className="shrink-0" aria-hidden="true">
                        {item.flag}
                      </span>
                      <span className="truncate">
                        <span className="font-semibold">{item.code}</span>{" "}
                        <span className="text-[10px] text-[#A8A6C2]">
                          {item.label}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-[#A78BFA]">
                      {item.symbol}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <p className="mt-1 border-t border-white/[0.06] px-2.5 pt-1.5 pb-1 text-[10px] text-[#A8A6C2]">
            {currencies.length} world currencies · Payments in INR
          </p>
        </div>
      )}
    </div>
  );
}
