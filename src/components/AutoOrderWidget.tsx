"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Search,
  XCircle,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useCurrency } from "./CurrencyProvider";
import { PlatformBadge } from "./PlatformBadge";
import { useToast } from "./ToastProvider";
import { calculateOrderPrice, formatDateTime, formatNumber, roundInr } from "@/lib/utils";

interface ServiceItem {
  _id: string;
  serviceId: number;
  providerServiceId?: string;
  name: string;
  platform: string;
  type?: string;
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
}

interface AutoOrderRow {
  _id: string;
  publicServiceId: number;
  providerServiceId?: string;
  serviceName: string;
  platform: string;
  link: string;
  quantityPerRun: number;
  intervalMinutes: number;
  startAt: string;
  endAt: string;
  nextRunAt: string;
  totalRuns: number;
  runsCompleted: number;
  pricePerRun: number;
  totalPrepaid: number;
  refundedAmount: number;
  status: "active" | "completed" | "cancelled";
  orderNumbers: number[];
  lastError?: string;
  createdAt: string;
}

const INTERVAL_OPTIONS = [
  { minutes: 30, label: "Every 30 Minutes" },
  { minutes: 60, label: "Every 1 Hour" },
  { minutes: 120, label: "Every 2 Hours" },
  { minutes: 180, label: "Every 3 Hours" },
  { minutes: 360, label: "Every 6 Hours" },
  { minutes: 720, label: "Every 12 Hours" },
  { minutes: 1440, label: "Every 24 Hours" },
];

function toLocalDatetimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AutoOrderWidget({
  services,
  walletBalance,
  isAdmin = false,
  onUpdated,
}: {
  services: ServiceItem[];
  walletBalance: number;
  isAdmin?: boolean;
  onUpdated: () => Promise<void>;
}) {
  const { formatPrice } = useCurrency();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services.find((s) => s.type !== "custom_comments")?._id || ""
  );
  const [link, setLink] = useState("");
  const [quantityPerRun, setQuantityPerRun] = useState("100");
  const [intervalMinutes, setIntervalMinutes] = useState(60);

  const [startAt, setStartAt] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 1, 0, 0);
    return toLocalDatetimeInput(d);
  });
  const [endAt, setEndAt] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 6);
    d.setMinutes(d.getMinutes() + 1, 0, 0);
    return toLocalDatetimeInput(d);
  });

  const [submitting, setSubmitting] = useState(false);
  const [autoOrders, setAutoOrders] = useState<AutoOrderRow[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const eligibleServices = useMemo(
    () => services.filter((s) => s.type !== "custom_comments"),
    [services]
  );

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^#/, "");
    if (!q) return eligibleServices.slice(0, 60);
    return eligibleServices
      .filter((s) => {
        const displayId = String(s.providerServiceId || s.serviceId).toLowerCase();
        return (
          displayId === q ||
          displayId.includes(q) ||
          String(s.serviceId).includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.platform.toLowerCase().includes(q)
        );
      })
      .slice(0, 30);
  }, [eligibleServices, search]);

  const activeService = useMemo(() => {
    return (
      eligibleServices.find((s) => s._id === selectedServiceId) ||
      filteredServices[0] ||
      null
    );
  }, [eligibleServices, filteredServices, selectedServiceId]);

  useEffect(() => {
    if (activeService) {
      setQuantityPerRun((prev) => {
        const n = Number(prev);
        if (!Number.isFinite(n) || n < activeService.minQuantity) {
          return String(activeService.minQuantity);
        }
        return prev;
      });
    }
  }, [activeService]);

  const loadList = useCallback(async () => {
    try {
      const res = await fetch("/api/auto-orders", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setAutoOrders(Array.isArray(data.autoOrders) ? data.autoOrders : []);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const plan = useMemo(() => {
    if (!activeService) {
      return { valid: false, error: "Select a service.", totalRuns: 0, pricePerRun: 0, totalPrepaid: 0, totalQuantity: 0 };
    }
    const qty = Math.floor(Number(quantityPerRun) || 0);
    if (qty < activeService.minQuantity) {
      return { valid: false, error: `Min quantity per run is ${activeService.minQuantity}.`, totalRuns: 0, pricePerRun: 0, totalPrepaid: 0, totalQuantity: 0 };
    }
    if (qty > activeService.maxQuantity) {
      return { valid: false, error: `Max quantity per run is ${activeService.maxQuantity}.`, totalRuns: 0, pricePerRun: 0, totalPrepaid: 0, totalQuantity: 0 };
    }
    const sDate = new Date(startAt);
    const eDate = new Date(endAt);
    if (Number.isNaN(sDate.getTime()) || Number.isNaN(eDate.getTime())) {
      return { valid: false, error: "Select valid start and end times.", totalRuns: 0, pricePerRun: 0, totalPrepaid: 0, totalQuantity: 0 };
    }
    if (eDate.getTime() < sDate.getTime()) {
      return { valid: false, error: "End time must be after Start time.", totalRuns: 0, pricePerRun: 0, totalPrepaid: 0, totalQuantity: 0 };
    }
    const intervalMs = intervalMinutes * 60 * 1000;
    const totalRuns = Math.floor((eDate.getTime() - sDate.getTime()) / intervalMs) + 1;
    if (totalRuns > 720) {
      return { valid: false, error: "Maximum 720 runs allowed per Auto Order.", totalRuns, pricePerRun: 0, totalPrepaid: 0, totalQuantity: 0 };
    }
    const pricePerRun = roundInr(
      calculateOrderPrice(qty, activeService.pricePer1000).total,
      4
    );
    const totalPrepaid = roundInr(pricePerRun * totalRuns, 2);
    return {
      valid: true,
      error: "",
      totalRuns,
      pricePerRun,
      totalPrepaid,
      totalQuantity: qty * totalRuns,
    };
  }, [activeService, quantityPerRun, startAt, endAt, intervalMinutes]);

  const insufficientBalance = !isAdmin && plan.valid && walletBalance < plan.totalPrepaid;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeService || !plan.valid) {
      showToast(plan.error || "Please complete all fields.", "error");
      return;
    }
    if (!link.trim()) {
      showToast("Please enter a valid target link.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/auto-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: activeService._id,
          link: link.trim(),
          quantityPerRun: Number(quantityPerRun),
          intervalMinutes,
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Unable to create Auto Order.", "error");
        return;
      }
      showToast(data.message || "Auto Order activated!", "success");
      setLink("");
      await Promise.all([loadList(), onUpdated()]);
    } catch {
      showToast("Network error while creating Auto Order.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(row: AutoOrderRow) {
    const remaining = Math.max(0, row.totalRuns - row.runsCompleted);
    const estRefund = roundInr(remaining * row.pricePerRun, 2);
    if (
      !confirm(
        `Cancel this Auto Order? Remaining ${remaining} run(s) (${formatPrice(estRefund)}) will be refunded to your wallet.`
      )
    ) {
      return;
    }
    setCancellingId(row._id);
    try {
      const res = await fetch(`/api/auto-orders/${row._id}/cancel`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Unable to cancel Auto Order.", "error");
        return;
      }
      showToast(data.message || "Auto Order cancelled.", "success");
      await Promise.all([loadList(), onUpdated()]);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center gap-2 text-indigo-700">
            <CalendarClock className="h-5 w-5" />
            <h2 className="text-base font-extrabold text-slate-900">
              Schedule Automatic Hourly Order
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              1. Search &amp; Select Service (Any Provider ID / Name)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search service ID (e.g. 5890) or name..."
                className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white sm:text-sm"
              />
            </div>
            <select
              value={activeService?._id || ""}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white sm:text-sm"
            >
              {filteredServices.map((s) => (
                <option key={s._id} value={s._id}>
                  #{s.providerServiceId || s.serviceId} {s.name} ({formatPrice(s.pricePer1000)}/1k)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              2. Target Public Link
            </label>
            <input
              type="url"
              required
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://instagram.com/yourhandle or post URL"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white sm:text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                3. Quantity Per Run
              </label>
              <input
                type="number"
                required
                min={activeService?.minQuantity || 1}
                max={activeService?.maxQuantity || 10000000}
                value={quantityPerRun}
                onChange={(e) => setQuantityPerRun(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-900 outline-none focus:border-indigo-500 focus:bg-white sm:text-sm"
              />
              {activeService && (
                <p className="mt-1 text-[10px] text-slate-500">
                  Min {formatNumber(activeService.minQuantity)} – Max{" "}
                  {formatNumber(activeService.maxQuantity)}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                4. Repeat Interval
              </label>
              <select
                value={intervalMinutes}
                onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-900 outline-none focus:border-indigo-500 focus:bg-white sm:text-sm"
              >
                {INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.minutes} value={opt.minutes}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                5. Start Time
              </label>
              <input
                type="datetime-local"
                required
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                6. End Time (Auto Stops Here)
              </label>
              <input
                type="datetime-local"
                required
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white sm:text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !plan.valid || insufficientBalance}
            className="flex w-full items-center justify-center gap-2 rounded-xl gradient-primary px-5 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:opacity-95 disabled:opacity-60"
          >
            <CalendarClock className="h-4 w-4" />
            {submitting
              ? "Activating Auto Order..."
              : plan.valid
              ? isAdmin
                ? `Start Auto Order — Admin Unlimited (${plan.totalRuns} runs)`
                : `Pay ${formatPrice(plan.totalPrepaid)} & Start Auto Order (${plan.totalRuns} runs)`
              : "Set Valid Schedule"}
          </button>

          {insufficientBalance && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Insufficient wallet balance ({formatPrice(walletBalance)} available). Please add funds first.
            </div>
          )}
        </form>

        {/* Live Cost Breakdown Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 lg:col-span-5">
          <h3 className="text-sm font-extrabold text-slate-900">
            Live Schedule &amp; Price Breakdown
          </h3>
          {activeService && (
            <div className="mt-3">
              <PlatformBadge platform={activeService.platform} />
              <p className="mt-2 text-xs font-bold text-slate-800">
                #{activeService.providerServiceId || activeService.serviceId}{" "}
                {activeService.name}
              </p>
            </div>
          )}

          {!plan.valid ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              {plan.error}
            </div>
          ) : (
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                <span className="text-slate-600">Total Scheduled Runs</span>
                <span className="font-mono font-extrabold text-slate-900">
                  {plan.totalRuns} runs
                </span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                <span className="text-slate-600">Qty per Run</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatNumber(Number(quantityPerRun) || 0)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                <span className="text-slate-600">Total Quantity Delivered</span>
                <span className="font-mono font-bold text-indigo-700">
                  {formatNumber(plan.totalQuantity)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                <span className="text-slate-600">Price per Run</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatPrice(plan.pricePerRun)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-3">
                <span className="font-extrabold text-indigo-950">
                  Total Upfront Payment
                </span>
                <span className="font-mono text-base font-extrabold text-indigo-700">
                  {formatPrice(plan.totalPrepaid)}
                </span>
              </div>
              <p className="pt-1 text-[11px] leading-relaxed text-slate-500">
                Full amount is prepaid from your wallet. First run executes
                automatically at Start Time, repeats every{" "}
                <strong>
                  {INTERVAL_OPTIONS.find((o) => o.minutes === intervalMinutes)?.label ||
                    `${intervalMinutes} min`}
                </strong>
                , and stops automatically at End Time. You can cancel anytime to
                receive an instant refund for remaining unspent runs.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* User's Auto Orders List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Clock className="h-4 w-4 text-indigo-600" />
            My Scheduled Auto Orders ({autoOrders.length})
          </h3>
          <button
            type="button"
            onClick={loadList}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
        </div>

        {loadingList ? (
          <div className="mt-4 h-20 animate-pulse rounded-xl bg-slate-100" />
        ) : autoOrders.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
            No Auto Orders yet. Schedule one above to start automatic recurring orders!
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {autoOrders.map((row) => {
              const pct = Math.min(
                100,
                Math.round((row.runsCompleted / Math.max(1, row.totalRuns)) * 100)
              );
              return (
                <div
                  key={row._id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformBadge platform={row.platform} />
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            row.status === "active"
                              ? "bg-emerald-100 text-emerald-800"
                              : row.status === "completed"
                              ? "bg-indigo-100 text-indigo-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {row.status === "completed" && (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {row.status === "cancelled" && (
                            <XCircle className="h-3 w-3" />
                          )}
                          {row.status}
                        </span>
                      </div>
                      <p className="mt-1.5 font-bold text-slate-900">
                        #{row.providerServiceId || row.publicServiceId}{" "}
                        {row.serviceName}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {row.link}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="font-mono font-extrabold text-slate-900">
                        {row.runsCompleted}/{row.totalRuns} runs
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Prepaid: {formatPrice(row.totalPrepaid)}
                      </div>
                      {row.refundedAmount > 0 && (
                        <div className="text-[10px] font-bold text-emerald-700">
                          Refunded: {formatPrice(row.refundedAmount)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span>
                      Qty: <strong>{formatNumber(row.quantityPerRun)}</strong> ·{" "}
                      Every{" "}
                      <strong>
                        {row.intervalMinutes >= 60 && row.intervalMinutes % 60 === 0
                          ? `${row.intervalMinutes / 60}h`
                          : `${row.intervalMinutes}m`}
                      </strong>{" "}
                      · Ends: <strong>{formatDateTime(row.endAt)}</strong>
                    </span>
                    {row.status === "active" && (
                      <button
                        type="button"
                        disabled={cancellingId === row._id}
                        onClick={() => handleCancel(row)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        {cancellingId === row._id
                          ? "Cancelling..."
                          : "Cancel & Refund"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
