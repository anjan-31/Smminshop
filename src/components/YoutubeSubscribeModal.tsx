"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Gift,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { PlatformIcon } from "./PlatformBadge";
import { useToast } from "./ToastProvider";
import { formatInr } from "@/lib/utils";

interface YoutubePromoState {
  enabled: boolean;
  configured: boolean;
  verificationMode: "oauth_subscription" | "channel_count";
  youtubeUrl: string;
  youtubeHandle: string;
  youtubeChannelId: string;
  rewardAmountInr: number;
  claimed: boolean;
  dismissed: boolean;
  isNewUser: boolean;
  hasPlacedOrder?: boolean;
  shouldShowPopup: boolean;
  pendingClaim: {
    baselineSubscribers: number;
    startedAt: string;
    youtubeChannelId: string;
  } | null;
}

export function YoutubeSubscribeModal({
  onWalletCredited,
  waitForPhone = false,
  waitForOtherModal = false,
}: {
  onWalletCredited?: () => Promise<void> | void;
  waitForPhone?: boolean;
  waitForOtherModal?: boolean;
}) {
  const { showToast } = useToast();
  const onWalletCreditedRef = useRef(onWalletCredited);
  const showToastRef = useRef(showToast);
  useEffect(() => {
    onWalletCreditedRef.current = onWalletCredited;
    showToastRef.current = showToast;
  }, [onWalletCredited, showToast]);

  const [promo, setPromo] = useState<YoutubePromoState | null>(null);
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
    let initTimer: ReturnType<typeof setTimeout> | undefined;

    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const ytBonus = params?.get("yt_bonus");
    const ytMsg = params?.get("yt_msg");

    if (ytBonus && typeof window !== "undefined") {
      initTimer = setTimeout(() => {
        if (!active) return;

        const liveParams = new URLSearchParams(window.location.search);
        liveParams.delete("yt_bonus");
        liveParams.delete("yt_msg");
        const nextQs = liveParams.toString();
        const nextUrl = `${window.location.pathname}${nextQs ? `?${nextQs}` : ""}${window.location.hash}`;
        window.history.replaceState({}, "", nextUrl);

        if (ytBonus === "credited" || ytBonus === "already_claimed") {
          const msg =
            ytMsg || "Verified! YouTube subscribe bonus added to your wallet.";
          showToastRef.current(msg, "success");
          setPromo((prev) =>
            prev ? { ...prev, claimed: true, shouldShowPopup: false } : prev
          );
          setManualOpen(false);
          void onWalletCreditedRef.current?.();
        } else {
          setManualOpen(true);
          setStep1Done(true);
          setStatusMessage({
            type: "error",
            text:
              ytMsg ||
              "YouTube subscription not detected yet — ₹0 credited. Subscribe first and retry.",
          });
        }
      }, 0);
    }

    fetch("/api/promotions/youtube-subscribe", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: YoutubePromoState | null) => {
        if (!active || !data) return;
        setPromo(data);
        if (data.pendingClaim) {
          setStep1Done(true);
        }
      })
      .catch(() => {
        // Ignore transient promo fetch failures
      });

    return () => {
      active = false;
      if (initTimer) clearTimeout(initTimer);
    };
  }, []);

  async function handleStartSubscribe() {
    if (!promo) return;
    setStarting(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/promotions/youtube-subscribe/start", {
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
            "Could not initialize YouTube verification right now.",
        });
        return;
      }
      setStep1Done(true);
      setStatusMessage({
        type: "info",
        text:
          promo.verificationMode === "oauth_subscription"
            ? `Subscribed to @${promo.youtubeHandle}? Click "Verify Subscription & Credit ₹${promo.rewardAmountInr}" below using the same Google/YouTube account.`
            : `Baseline captured. Wait 5 seconds after subscribing to @${promo.youtubeHandle} and click Verify & Credit ₹${promo.rewardAmountInr}.`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while preparing YouTube verification.",
      });
    } finally {
      setStarting(false);
    }
  }

  async function handleVerifyClick() {
    if (!promo) return;

    setVerifying(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/promotions/youtube-subscribe/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.error || "Unable to verify subscription right now.",
        });
        return;
      }

      if (data.credited || data.alreadyClaimed) {
        setStatusMessage({
          type: "success",
          text: data.message,
        });
        showToast(data.message, "success");
        setPromo((prev) =>
          prev ? { ...prev, claimed: true, shouldShowPopup: false } : prev
        );
        if (onWalletCredited) {
          await onWalletCredited();
        }
        return;
      }

      setStatusMessage({
        type: "error",
        text:
          data.message ||
          "Subscription not detected yet — ₹0 credited. Subscribe first and try again.",
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while checking YouTube subscription.",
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
    await fetch("/api/promotions/youtube-subscribe/dismiss", {
      method: "POST",
    }).catch(() => undefined);
  }

  if (
    !promo ||
    !promo.enabled ||
    promo.claimed ||
    !promo.isNewUser ||
    waitForPhone
  ) {
    return null;
  }

  const modalOpen =
    manualOpen ||
    (!waitForOtherModal && !dismissedLocal && Boolean(promo.shouldShowPopup));

  return (
    <>
      {!modalOpen && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 via-white to-amber-50 px-4 py-3 shadow-xs">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white">
              <PlatformIcon platform="YouTube" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="break-words text-xs font-extrabold text-slate-900 sm:text-sm">
                Subscribe @{promo.youtubeHandle} on YouTube &amp; Get{" "}
                {formatInr(promo.rewardAmountInr)} Instant Bonus
              </p>
              <p className="text-[11px] text-slate-600">
                Wallet credits automatically as soon as your YouTube subscription
                is verified.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="w-full sm:w-auto shrink-0 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-red-700"
          >
            Claim {formatInr(promo.rewardAmountInr)} YT Bonus
          </button>
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="yt-subscribe-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close YouTube bonus popup"
              className="absolute right-3 top-3 z-10 rounded-full bg-black/25 p-1.5 text-white hover:bg-black/40"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="bg-gradient-to-br from-[#020b24] via-[#7f1d1d] to-[#dc2626] px-5 py-5 sm:px-6 sm:py-6 text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-950">
                <Gift className="h-3.5 w-3.5" />
                YouTube Reward • {formatInr(promo.rewardAmountInr)} Free
              </span>
              <h2
                id="yt-subscribe-modal-title"
                className="mt-3 text-xl font-extrabold leading-tight"
              >
                Subscribe @{promo.youtubeHandle} on YouTube &amp; Get{" "}
                {formatInr(promo.rewardAmountInr)}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-red-100">
                Subscribe to our official YouTube channel and verify. If your
                subscription to @{promo.youtubeHandle} is verified,{" "}
                {formatInr(promo.rewardAmountInr)} is credited automatically to
                your wallet.
              </p>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              {promo.hasPlacedOrder === false && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  Place at least <strong>1 order</strong> first to redeem this{" "}
                  {formatInr(promo.rewardAmountInr)} YouTube subscribe bonus.
                </div>
              )}

              {!promo.configured && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  Live auto-verification requires configuring{" "}
                  {promo.verificationMode === "oauth_subscription"
                    ? "Google OAuth & YouTube Data API v3"
                    : "a YouTube Data API key"}{" "}
                  in Admin Settings. No bonus is credited until verified.
                </div>
              )}

              {statusMessage && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium break-words ${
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
                  href={promo.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void handleStartSubscribe()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-red-700"
                >
                  {starting ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  ) : (
                    <ExternalLink className="h-4 w-4 shrink-0" />
                  )}
                  <span>1. Open @{promo.youtubeHandle} &amp; Subscribe</span>
                </a>

                {promo.verificationMode === "oauth_subscription" &&
                step1Done &&
                !verifying &&
                promo.configured &&
                !promo.claimed &&
                promo.hasPlacedOrder !== false ? (
                  <a
                    href="/api/promotions/youtube-subscribe/oauth-start"
                    onClick={() => setVerifying(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#166534]"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>
                      2. Verify Subscribe &amp; Credit{" "}
                      {formatInr(promo.rewardAmountInr)}
                    </span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={
                      !step1Done ||
                      verifying ||
                      !promo.configured ||
                      promo.hasPlacedOrder === false
                    }
                    onClick={() => void handleVerifyClick()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#166534] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    {verifying ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin shrink-0" />
                        <span>Checking Subscription...</span>
                      </>
                    ) : promo.claimed ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Bonus Credited!</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        <span>
                          2. Verify Subscribe &amp; Credit{" "}
                          {formatInr(promo.rewardAmountInr)}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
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
