"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Phone } from "lucide-react";
import { useToast } from "./ToastProvider";

export function CompletePhoneModal({
  userEmail,
  onPhoneSaved,
}: {
  userEmail: string;
  onPhoneSaved: () => Promise<void> | void;
}) {
  const { showToast } = useToast();
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSaving(true);
    try {
      const res = await fetch("/api/auth/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          data.error || "Please enter a valid 10-digit mobile number."
        );
        return;
      }
      showToast(data.message || "Mobile number saved!", "success");
      await onPhoneSaved();
    } catch {
      setErrorMsg("Network error while saving your mobile number.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-phone-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-[#020b24] via-[#0a236b] to-[#0057e7] px-5 py-5 sm:px-6 sm:py-6 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-950">
            <Phone className="h-3.5 w-3.5" />
            Quick Account Step
          </span>
          <h2
            id="complete-phone-title"
            className="mt-3 text-xl font-extrabold leading-tight"
          >
            Add Your Mobile Number to Continue
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-sky-100">
            Signed in as <span className="font-bold break-all">{userEmail}</span>. Enter
            your active WhatsApp / mobile number for order alerts and wallet
            support.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5 sm:p-6">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="post-login-phone-input"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Mobile / WhatsApp Number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="post-login-phone-input"
                type="tel"
                required
                autoFocus
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210 or 9876543210"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:bg-white"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              10-digit Indian numbers automatically format to +91.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl gradient-primary py-3 text-sm font-extrabold text-white shadow-md hover:opacity-95 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? "Saving Mobile Number..." : "Save Mobile Number & Continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
