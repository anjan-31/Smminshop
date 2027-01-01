"use client";

import { useEffect, useState } from "react";
import {
  buildWhatsappHref,
  DEFAULT_WHATSAPP_NUMBER,
  WhatsAppIcon,
} from "@/components/WhatsAppIcon";

export function WhatsAppFloatButton() {
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_WHATSAPP_NUMBER);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetch("/api/settings/public", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const dynamicNumber =
            data?.supportWhatsapp ?? data?.settings?.supportWhatsapp;
          if (!cancelled && dynamicNumber) {
            setWhatsappNumber(String(dynamicNumber));
          }
        })
        .catch(() => {
          // Keep default support number when public settings endpoint is unavailable.
        });
    }, 3500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const href = buildWhatsappHref(whatsappNumber);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with SMMIN support on WhatsApp (${whatsappNumber})`}
      title={`WhatsApp Support: ${whatsappNumber}`}
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#166534] p-3 sm:px-4 sm:py-3 text-white shadow-lg shadow-emerald-950/30 ring-2 ring-white/95 transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#14532d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] print:hidden"
    >
      <WhatsAppIcon className="h-6 w-6 shrink-0" />
      <span className="hidden text-xs font-extrabold tracking-wide sm:inline">
        WhatsApp Support
      </span>
    </a>
  );
}
