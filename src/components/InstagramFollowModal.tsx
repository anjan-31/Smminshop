"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Gift,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { useToast } from "./ToastProvider";
import { formatInr } from "@/lib/utils";

interface PromoState {
  enabled: boolean;
  configured: boolean;
  instagramUrl: string;
  instagramUsername: string;
  rewardAmountInr: number;
  claimed: boolean;
  dismissed: boolean;
  isNewUser: boolean;
  hasPlacedOrder?: boolean;
  shouldShowPopup: boolean;
  pendingClaim: {
    baselineFollowers: number;
    startedAt: string;
    instagramUsername: string;
  } | null;
}

export function InstagramFollowModal({
  onWalletCredited,
  waitForPhone = false,
  onOpenChange,
}: {
  onWalletCredited?: () => Promise<void> | void;
  waitForPhone?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}) {
  const { showToast } = useToast();
  const [promo, setPromo] = useState<PromoState | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [dismissedLocal, setDismissedLocal] = useState(false);
  const [step1Done, setStep1Done] = useState(false);
  const [starting, setStarting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "info" | "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/promotions/instagram-follow", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PromoState | null) => {
        if (!active || !data) return;
        setPromo(data);
        if (data.pendingClaim) {
          setStep1Done(true);
        }
      })
      .catch(() => {
        // Ignore transient promo fetch errors so dashboard remains unobstructed.
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleStartFollow() {
    if (!promo) return;
    setStarting(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/promotions/instagram-follow/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text:
            data.error ||
            "Could not start live follower verification right now.",
        });
        return;
      }
      setStep1Done(true);
      setStatusMessage({
        type: "info",
        text: `Baseline locked. After tapping Follow on @${promo.instagramUsername}, wait 5 seconds and click Verify & Claim ₹${promo.rewardAmountInr}.`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while preparing Instagram verification.",
      });
    } finally {
      setStarting(false);
    }
  }

  async function handleVerifyFollow() {
    if (!promo) return;
    setVerifying(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/promotions/instagram-follow/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.error || "Unable to verify follow right now.",
        });
        return;
      }

      if (data.credited || data.alreadyClaimed) {
        setStatusMessage({
          type: "success",
          text: data.message,
        });
        showToast(data.message, "success");
        setPromo((prev) => (prev ? { ...prev, claimed: true, shouldShowPopup: false } : prev));
        if (onWalletCredited) {
          await onWalletCredited();
        }
        return;
      }

      setStatusMessage({
        type: "error",
        text:
          data.message ||
          "Follower increase was not detected yet — ₹0 credited. Please follow on Instagram first.",
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while checking Instagram follow status.",
      });
    } finally {
      setVerifying(false);
    }
  }

  async function handleDismiss() {
    setManualOpen(false);
    setDismissedLocal(true);
    setPromo((prev) =>
      prev ? { ...prev, dismissed: true, shouldShowPopup: false } : prev
    );
    await fetch("/api/promotions/instagram-follow/dismiss", {
      method: "POST",
    }).catch(() => undefined);
  }

  const modalOpen =
    Boolean(promo && promo.enabled && !promo.claimed && promo.isNewUser && !waitForPhone) &&
    (manualOpen || (!dismissedLocal && Boolean(promo?.shouldShowPopup)));

  useEffect(() => {
    onOpenChange?.(modalOpen);
  }, [modalOpen, onOpenChange]);

  if (!promo || !promo.enabled || promo.claimed || !promo.isNewUser || waitForPhone) {
    return null;
  }

  return (
    <>
      {!modalOpen && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-200 bg-gradient-to-r from-pink-50 via-white to-amber-50 px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#9d174d] text-white">
              <Gift className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-slate-900 sm:text-sm">
                Follow @{promo.instagramUsername} &amp; Get{" "}
                {formatInr(promo.rewardAmountInr)} Instant Bonus
              </p>
              <p className="text-[11px] text-slate-600">
                Wallet credits automatically as soon as your follow increases
                our Instagram followers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="rounded-xl bg-[#9d174d] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#831843]"
          >
            Claim {formatInr(promo.rewardAmountInr)} Bonus
          </button>
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ig-follow-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close bonus popup"
              className="absolute right-3 top-3 z-10 rounded-full bg-black/25 p-1.5 text-white hover:bg-black/40"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Branded Header */}
            <div className="bg-gradient-to-br from-[#020b24] via-[#831843] to-[#9d174d] px-5 py-5 sm:px-6 sm:py-6 text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-950">
                <Gift className="h-3.5 w-3.5" />
                Instagram Reward • {formatInr(promo.rewardAmountInr)} Free
              </span>
              <h2
                id="ig-follow-modal-title"
                className="mt-3 text-xl font-extrabold leading-tight"
              >
                Follow @{promo.instagramUsername} on Instagram &amp; Get{" "}
                {formatInr(promo.rewardAmountInr)}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-pink-100">
                Follow our official page and verify. If follower count on @
                {promo.instagramUsername} increases,{" "}
                {formatInr(promo.rewardAmountInr)} is added automatically to
                your wallet.
              </p>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              {promo.hasPlacedOrder === false && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  Place at least <strong>1 order</strong> first to redeem this{" "}
                  {formatInr(promo.rewardAmountInr)} Instagram follow bonus.
                </div>
              )}

              {!promo.configured && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  Live auto-verification requires connecting the official Meta
                  Graph API token in Admin Settings. No bonus is credited until
                  live follower growth is verified.
                </div>
              )}

              {statusMessage && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    statusMessage.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : statusMessage.type === "error"
                        ? "border-rose-200 bg-rose-50 text-rose-800"
                        : "border-sky-200 bg-sky-50 text-sky-900"
                  }`}
                >
                  {statusMessage.text}
                </div>
              )}

              <div className="space-y-2.5">
                <a
                  href={promo.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void handleStartFollow()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#9d174d] px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#831843]"
                >
                  {starting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ExternalLink className="h-4 w-4" />
                  )}
                  1. Open @{promo.instagramUsername} &amp; Follow
                </a>

                <button
                  type="button"
                  disabled={
                    !step1Done ||
                    verifying ||
                    !promo.configured ||
                    promo.hasPlacedOrder === false
                  }
                  onClick={() => void handleVerifyFollow()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#166534] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {verifying ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Checking Follower Count...
                    </>
                  ) : promo.claimed ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Bonus Credited!
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      2. Verify Follow &amp; Credit{" "}
                      {formatInr(promo.rewardAmountInr)}
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                <span>One-time per user &amp; verified number</span>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="font-semibold text-slate-600 underline hover:text-slate-900"
                >
                  Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
