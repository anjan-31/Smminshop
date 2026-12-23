"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Smartphone,
  QrCode,
  Wallet,
  ShieldCheck,
  AlertCircle,
  Zap,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { trackEvent } from "@/lib/analytics";
import { formatDateTime, formatInr, roundInr } from "@/lib/utils";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Razorpay?: any;
  }
}

interface TransactionItem {
  _id: string;
  transactionId: string;
  type: string;
  amount: number;
  feeAmount?: number;
  bonusAmount: number;
  balanceAfter: number;
  paymentMethod: string;
  status: string;
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
  description: string;
  failureReason?: string;
  createdAt: string;
}

const PAYMENT_METHODS = [
  { id: "upi", label: "UPI ID / Intent", icon: Smartphone },
  { id: "gpay", label: "Google Pay", icon: Zap },
  { id: "phonepe", label: "PhonePe", icon: Smartphone },
  { id: "paytm", label: "Paytm", icon: Wallet },
  { id: "qr", label: "QR Code Scan", icon: QrCode },
] as const;

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function AddFundsPage() {
  const { showToast } = useToast();

  const [amount, setAmount] = useState("500");
  const [method, setMethod] = useState<
    "upi" | "gpay" | "phonepe" | "paytm" | "qr"
  >("upi");
  const [minDeposit, setMinDeposit] = useState(10);
  const [maxDeposit, setMaxDeposit] = useState(100000);
  const [feePercent, setFeePercent] = useState(2);
  const [bonusPercent, setBonusPercent] = useState(0);
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);

  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    const [cfgRes, txnRes] = await Promise.all([
      fetch("/api/settings/public", { cache: "no-store" }),
      fetch("/api/transactions", { cache: "no-store" }),
    ]);

    if (cfgRes.ok) {
      const cfg = await cfgRes.json();
      setMinDeposit(cfg.minDepositInr ?? 10);
      setMaxDeposit(cfg.maxDepositInr ?? 100000);
      setFeePercent(cfg.depositFeePercent ?? 2);
      setBonusPercent(cfg.bonusPercentOnDeposit ?? 0);
      setRazorpayEnabled(Boolean(cfg.razorpayEnabled));
    }
    if (txnRes.ok) {
      const txns = await txnRes.json();
      setTransactions(txns.transactions || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/settings/public", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/transactions", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ]).then(([cfg, txns]) => {
      if (!active) return;
      if (cfg) {
        setMinDeposit(cfg.minDepositInr ?? 10);
        setMaxDeposit(cfg.maxDepositInr ?? 100000);
        setFeePercent(cfg.depositFeePercent ?? 2);
        setBonusPercent(cfg.bonusPercentOnDeposit ?? 0);
        setRazorpayEnabled(Boolean(cfg.razorpayEnabled));
      }
      if (txns) {
        setTransactions(txns.transactions || []);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleCheckout(
    e: React.FormEvent,
    refreshMe: () => Promise<void>
  ) {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric < minDeposit || numeric > maxDeposit) {
      showToast(
        `Deposit must be between ${formatInr(minDeposit)} and ${formatInr(
          maxDeposit
        )}.`,
        "error"
      );
      return;
    }

    setProcessing(true);
    try {
      const orderRes = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: numeric, paymentMethod: method }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        showToast(orderData.error || "Payment initialization failed", "error");
        setProcessing(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        showToast("Could not load Razorpay Checkout script.", "error");
        setProcessing(false);
        return;
      }

      trackEvent("begin_checkout", {
        value: numeric,
        currency: "INR",
        payment_method: method,
      });

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: orderData.siteName || "SMMin",
        description: `Wallet Deposit (${method.toUpperCase()})`,
        image: orderData.logoUrl || "https://smmin.shop/logo.png",
        order_id: orderData.orderId,
        prefill: orderData.prefill,
        theme: { color: "#8B5CF6" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok) {
              trackEvent("purchase", {
                value: numeric,
                currency: "INR",
                transaction_id: response.razorpay_payment_id,
              });
              showToast(
                verifyData.message || "Payment verified and credited!",
                "success"
              );
            } else {
              showToast(
                verifyData.error ||
                  "Verification pending webhook confirmation.",
                "error"
              );
            }
            setProcessing(false);
            await Promise.all([loadData(), refreshMe()]);
          } catch {
            showToast(
              "Awaiting Razorpay webhook verification. Balance updates automatically once confirmed.",
              "info"
            );
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            loadData();
          },
        },
      });

      rzp.on(
        "payment.failed",
        async (resp: { error?: { description?: string; metadata?: { payment_id?: string } } }) => {
          await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              failed: true,
              razorpay_order_id: orderData.orderId,
              razorpay_payment_id: resp?.error?.metadata?.payment_id,
              reason: resp?.error?.description || "Payment declined",
            }),
          }).catch(() => undefined);
          showToast(
            resp?.error?.description || "Payment failed at Razorpay.",
            "error"
          );
          setProcessing(false);
          loadData();
        }
      );

      rzp.open();
    } catch {
      showToast("Error starting Razorpay checkout", "error");
      setProcessing(false);
    }
  }

  return (
    <DashboardShell>
      {({ wallet, refreshMe }) => (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Add Funds to Wallet
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Instant Indian UPI, Google Pay, PhonePe, Paytm & QR top-ups via
                Razorpay.
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-3">
              <div className="text-[11px] font-bold uppercase text-indigo-700">
                Current Balance
              </div>
              <div className="text-xl font-extrabold text-indigo-950">
                {formatInr(wallet.balance)}
              </div>
            </div>
          </div>

          {!razorpayEnabled && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <strong>Razorpay Credentials Not Configured:</strong> Set{" "}
                <code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code>,
                and <code>RAZORPAY_WEBHOOK_SECRET</code> in environment variables
                to process live UPI/QR deposits.
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => handleCheckout(e, refreshMe)}
              className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-5 lg:col-span-5"
            >
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. Select Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = method === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setMethod(pm.id)}
                        className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-white"
                        }`}
                      >
                        <pm.icon className="h-5 w-5 mb-1.5 text-indigo-600" />
                        <span className="text-xs font-bold">{pm.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                  <label className="text-xs font-bold text-slate-700">
                    2. Deposit Amount (INR)
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Min: {formatInr(minDeposit)} · Max: {formatInr(maxDeposit)}
                  </span>
                </div>
                <input
                  type="number"
                  min={minDeposit}
                  max={maxDeposit}
                  step="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-lg font-extrabold text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[100, 500, 1000, 2500, 5000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 hover:border-indigo-300"
                    >
                      +₹{preset}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const paidVal = Math.max(0, Number(amount) || 0);
                const feeVal = feePercent > 0 ? roundInr((paidVal * feePercent) / 100, 2) : 0;
                const bonusVal = bonusPercent > 0 ? roundInr((paidVal * bonusPercent) / 100, 2) : 0;
                const netCredited =
                  paidVal > 0 ? Math.max(0.01, roundInr(paidVal - feeVal + bonusVal, 2)) : 0;
                return (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Razorpay Payment</span>
                      <span className="font-bold text-slate-900">{formatInr(paidVal)}</span>
                    </div>
                    {feePercent > 0 && (
                      <div className="flex items-center justify-between text-rose-700">
                        <span>Gateway Processing Fee ({feePercent}%)</span>
                        <span className="font-bold">-{formatInr(feeVal)}</span>
                      </div>
                    )}
                    {bonusPercent > 0 && (
                      <div className="flex items-center justify-between text-emerald-700">
                        <span>Deposit Bonus (+{bonusPercent}%)</span>
                        <span className="font-bold">+{formatInr(bonusVal)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-indigo-950">
                      <span>You Will Receive in Wallet</span>
                      <span className="text-indigo-700">{formatInr(netCredited)}</span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Wallet balance is credited strictly after server-side Razorpay
                  payment verification & webhook confirmation.
                </span>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full rounded-xl gradient-primary px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 disabled:opacity-60"
              >
                {processing
                  ? "Verifying Payment..."
                  : `Pay ${formatInr(Number(amount) || 0)} Securely`}
              </button>
            </form>

            {/* Transaction History */}
            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs lg:col-span-7">
              <h2 className="text-base font-extrabold text-slate-900">
                Wallet Transaction History
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Deposits, order charges, refunds, and bonuses.
              </p>

              {transactions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                  No wallet transactions yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Ref ID</th>
                        <th className="px-3 py-2.5">Details</th>
                        <th className="px-3 py-2.5">Amount</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transactions.map((t) => (
                        <tr key={t._id}>
                          <td className="px-3 py-3 font-mono font-bold text-slate-600 whitespace-nowrap">
                            {t.transactionId}
                          </td>
                          <td className="px-3 py-3 min-w-[180px]">
                            <div className="break-words font-semibold text-slate-900">
                              {t.description}
                            </div>
                            <div className="break-all text-[11px] text-slate-400">
                              {t.paymentMethod.toUpperCase()}
                              {t.razorpayPaymentId
                                ? ` · ${t.razorpayPaymentId}`
                                : ""}
                            </div>
                            {t.failureReason && (
                              <div className="text-[11px] text-rose-600">
                                {t.failureReason}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                            {t.type === "order_debit" || t.type === "admin_debit"
                              ? "-"
                              : "+"}
                            {formatInr(
                              t.type === "deposit" && (t.feeAmount || 0) > 0
                                ? Math.max(
                                    0.01,
                                    roundInr(
                                      t.amount - (t.feeAmount || 0) + (t.bonusAmount || 0),
                                      2
                                    )
                                  )
                                : t.amount
                            )}
                            {(t.feeAmount || 0) > 0 && (
                              <div className="text-[10px] font-medium text-slate-500">
                                Paid {formatInr(t.amount)} (-{formatInr(t.feeAmount || 0)} fee)
                              </div>
                            )}
                            {t.bonusAmount > 0 && (
                              <div className="text-[10px] text-emerald-600">
                                +{formatInr(t.bonusAmount)} bonus
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <StatusBadge status={t.status} />
                          </td>
                          <td className="px-3 py-3 text-slate-500 whitespace-nowrap">
                            {formatDateTime(t.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
