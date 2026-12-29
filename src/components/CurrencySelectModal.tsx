"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Globe, Search } from "lucide-react";
import { useCurrency, type CurrencyCode } from "./CurrencyProvider";

export function CurrencySelectModal({
  userId,
  waitForPhone = false,
}: {
  userId?: string;
  waitForPhone?: boolean;
}) {
  const { currency, currencies, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<CurrencyCode>(currency);
  const [search, setSearch] = useState("");

  const storageKey = userId
    ? `smmin_currency_prompted_${userId}`
    : "smmin_currency_prompted";

  useEffect(() => {
    if (waitForPhone) return;
    try {
      const done = window.localStorage.getItem(storageKey);
      if (!done) {
        setSelected(currency);
        setOpen(true);
      }
    } catch {
      // ignore storage errors
    }
    // Only check once when user loads dashboard / finishes phone prompt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, waitForPhone]);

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

  if (!open) return null;

  function handleConfirm() {
    setCurrency(selected);
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // ignore storage errors
    }
    setOpen(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="currency-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0B0914]/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[#A78BFA]/25 bg-[#191629] p-5 text-[#F8FAFC] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] sm:p-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#A78BFA]/30 bg-[#8B5CF6]/15 text-[#A78BFA]">
            <Globe className="h-5 w-5" />
          </div>
          <h2
            id="currency-modal-title"
            className="mt-3 text-lg font-extrabold tracking-tight text-[#F8FAFC]"
          >
            Choose Your Currency
          </h2>
          <p className="mt-1 text-xs text-[#A8A6C2]">
            {currencies.length}+ world currencies supported. You can change this
            anytime later from Settings.
          </p>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A6C2]" />
          <input
            type="text"
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search currency or country (e.g. INR, USD, BDT)..."
            aria-label="Search world currency"
            className="w-full rounded-xl border border-white/[0.12] bg-[#100D1C] pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder-[#A8A6C2]/70 outline-none focus:border-[#8B5CF6] sm:text-sm"
          />
        </div>

        <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto pr-0.5">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#A8A6C2]">
              No matching currency found.
            </p>
          ) : (
            filtered.map((item) => {
              const active = selected === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setSelected(item.code)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? "border-[#8B5CF6] bg-[#8B5CF6]/20 shadow-[0_0_20px_-8px_rgba(139,92,246,0.7)]"
                      : "border-white/[0.08] bg-[#100D1C]/70 hover:border-[#A78BFA]/35"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="shrink-0 text-base" aria-hidden="true">
                      {item.flag}
                    </span>
                    <span className="min-w-0 truncate">
                      <span className="text-xs font-bold text-[#F8FAFC]">
                        {item.code}{" "}
                        <span className="font-mono text-[#A78BFA]">
                          ({item.symbol})
                        </span>
                      </span>
                      <span className="block truncate text-[10px] text-[#A8A6C2]">
                        {item.label}
                      </span>
                    </span>
                  </span>
                  {active && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8B5CF6] text-[#F8FAFC]">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          className="smm-btn-primary mt-4 w-full rounded-xl py-2.5 text-sm font-bold"
        >
          Continue with {selected}
        </button>

        <p className="mt-2.5 text-center text-[10px] text-[#A8A6C2]">
          Payments are processed securely in INR via Razorpay UPI.
        </p>
      </div>
    </div>
  );
}
