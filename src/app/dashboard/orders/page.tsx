"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  XCircle,
  Eye,
  RotateCw,
  X,
  RotateCcw,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime, formatInr, formatNumber } from "@/lib/utils";

interface OrderRecord {
  _id: string;
  orderNumber: number;
  orderCode: string;
  serviceName: string;
  platform: string;
  link: string;
  comments?: string;
  quantity: number;
  totalPrice: number;
  status: string;
  startCount: number;
  remains: number;
  refillAvailable: boolean;
  refillStatus: string;
  cancelAvailable: boolean;
  cancelRequested: boolean;
  providerOrderId?: string;
  statusHistory?: { status: string; note: string; timestamp: string }[];
  createdAt: string;
}

const STATUS_TABS = [
  "All",
  "Pending",
  "Processing",
  "In Progress",
  "Completed",
  "Partial",
  "Cancelled",
  "Refunded",
];

export default function OrderHistoryPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reorderBusyId, setReorderBusyId] = useState<string | null>(null);
  const [refreshingAll, setRefreshingAll] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (statusFilter !== "All") params.set("status", statusFilter);
      const res = await fetch(`/api/orders?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter !== "All") params.set("status", statusFilter);
    fetch(`/api/orders?${params.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setOrders(data.orders || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter]);

  async function handleAction(
    orderId: string,
    action: "refill" | "cancel" | "sync",
    refreshMe: () => Promise<void>
  ) {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/${action}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || `Unable to ${action}`, "error");
        return;
      }
      showToast(data.message || `Order ${action} processed`, "success");
      await Promise.all([loadOrders(), refreshMe()]);
    } catch {
      showToast("Network error", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRefreshAll() {
    setRefreshingAll(true);
    try {
      await fetch("/api/orders/sync", { method: "POST", cache: "no-store" });
    } catch {
      // ignore; loadOrders will still reflect latest DB state
    } finally {
      await loadOrders();
      setRefreshingAll(false);
    }
  }

  async function handleReorder(orderId: string) {
    setReorderBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/reorder`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to reorder", "error");
        return;
      }
      showToast(data.message || "Order reordered", "success");
      await loadOrders();
    } catch {
      showToast("Network error", "error");
    } finally {
      setReorderBusyId(null);
    }
  }

  return (
    <DashboardShell>
      {({ refreshMe }) => (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Order History
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track progress, view start counts, request eligible refills, or
              cancel pending orders.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap gap-2">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    statusFilter === tab
                      ? "gradient-primary text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab}
                </button>
              ))}
              <button
                type="button"
                onClick={handleRefreshAll}
                disabled={loading || refreshingAll}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 ${loading || refreshingAll ? "opacity-60 cursor-not-allowed" : ""}`}
                title={refreshingAll ? "Refreshing…" : "Refresh all orders"}
                aria-label="Refresh all orders"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshingAll ? "animate-spin" : ""}`} />
                {refreshingAll ? " Refreshing…" : " Refresh All"}
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Order ID (e.g. 100001), service name, or link..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          {loading ? (
            <div className="h-60 animate-pulse rounded-2xl bg-slate-200" />
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              No matching orders found.
            </div>
          ) : (
            <>
              {/* Mobile single-screen list - all orders, no slide/pagination */}
              <div className="md:hidden space-y-3">
                {orders.map((ord) => {
                  const canRefill =
                    ord.refillAvailable &&
                    (ord.status === "Completed" || ord.status === "Partial") &&
                    ord.refillStatus === "none";
                  const canCancel =
                    ord.cancelAvailable &&
                    !ord.cancelRequested &&
                    ["Pending", "Processing", "In Progress"].includes(
                      ord.status
                    );
                  return (
                    <div
                      key={ord._id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <PlatformBadge platform={ord.platform} />
                          <span className="font-mono font-bold text-slate-800">
                            #{ord.orderNumber}
                          </span>
                        </div>
                        <StatusBadge status={ord.status} />
                      </div>
                      <div className="mt-2 break-words font-bold text-slate-900 text-sm">
                        {ord.serviceName}
                      </div>
                      <div className="mt-1 truncate text-xs text-indigo-600">
                        {ord.link}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>Qty: {formatNumber(ord.quantity)}</span>
                        <span>Remains: {formatNumber(ord.remains)}</span>
                        <span className="font-extrabold text-slate-900">
                          {formatInr(ord.totalPrice)}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {formatDateTime(ord.createdAt)}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3 w-3" />
                          Details
                        </button>
                        {ord.providerOrderId && (
                          <button
                            type="button"
                            disabled={busyId === ord._id}
                            onClick={() => handleAction(ord._id, "sync", refreshMe)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                          >
                            <RotateCw className="h-3 w-3" />
                            Sync
                          </button>
                        )}
                        {canRefill && (
                          <button
                            type="button"
                            disabled={busyId === ord._id}
                            onClick={() => handleAction(ord._id, "refill", refreshMe)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Refill
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            disabled={busyId === ord._id}
                            onClick={() => handleAction(ord._id, "cancel", refreshMe)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            <XCircle className="h-3 w-3" />
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={
                            reorderBusyId === ord._id ||
                            ["Cancelled", "Refunded"].includes(ord.status)
                          }
                          onClick={() => handleReorder(ord._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Reorder
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5">Order ID</th>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5">Service & Link</th>
                      <th className="px-4 py-3.5">Qty</th>
                      <th className="px-4 py-3.5">Charge</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((ord) => {
                      const canRefill =
                        ord.refillAvailable &&
                        (ord.status === "Completed" || ord.status === "Partial") &&
                        ord.refillStatus === "none";
                      const canCancel =
                        ord.cancelAvailable &&
                        !ord.cancelRequested &&
                        ["Pending", "Processing", "In Progress"].includes(
                          ord.status
                        );

                      return (
                        <tr key={ord._id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                            #{ord.orderNumber}
                          </td>
                          <td className="px-4 py-4 text-slate-500 whitespace-nowrap">
                            {formatDateTime(ord.createdAt)}
                          </td>
                          <td className="px-4 py-4 max-w-xs">
                            <PlatformBadge platform={ord.platform} />
                            <div className="mt-1 break-words font-bold text-slate-900">
                              {ord.serviceName}
                            </div>
                            <div className="max-w-[180px] sm:max-w-xs truncate text-indigo-600">
                              {ord.link}
                            </div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="font-bold text-slate-900">
                              {formatNumber(ord.quantity)}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Remains: {formatNumber(ord.remains)}
                            </div>
                          </td>
                          <td className="px-4 py-4 font-extrabold text-slate-900 whitespace-nowrap">
                            {formatInr(ord.totalPrice)}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <StatusBadge status={ord.status} />
                              {ord.providerOrderId && (
                                <button
                                  type="button"
                                  disabled={busyId === ord._id}
                                  onClick={() =>
                                    handleAction(ord._id, "sync", refreshMe)
                                  }
                                  className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-50"
                                  title="Sync live status"
                                >
                                  <RotateCw className="h-3 w-3" />
                                </button>
                              )}
                              {ord.refillStatus !== "none" && (
                                <div className="mt-1 text-[10px] font-semibold text-indigo-600 capitalize">
                                  Refill: {ord.refillStatus}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(ord)}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                                title="Order details"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              {ord.providerOrderId && (
                                <button
                                  type="button"
                                  disabled={busyId === ord._id}
                                  onClick={() =>
                                    handleAction(ord._id, "sync", refreshMe)
                                  }
                                  className="rounded-lg border border-slate-200 p-1.5 text-indigo-600 hover:bg-indigo-50"
                                  title="Sync live status"
                                >
                                  <RotateCw className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {canRefill && (
                                <button
                                  type="button"
                                  disabled={busyId === ord._id}
                                  onClick={() =>
                                    handleAction(ord._id, "refill", refreshMe)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-700 hover:bg-emerald-100"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  Refill
                                </button>
                              )}
                              {canCancel && (
                                <button
                                  type="button"
                                  disabled={busyId === ord._id}
                                  onClick={() =>
                                    handleAction(ord._id, "cancel", refreshMe)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 font-bold text-rose-700 hover:bg-rose-100"
                                >
                                  <XCircle className="h-3 w-3" />
                                  Cancel
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={
                                  reorderBusyId === ord._id ||
                                  ["Cancelled", "Refunded"].includes(ord.status)
                                }
                                onClick={() => handleReorder(ord._id)}
                                className="ml-2 inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Reorder
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  </table>
                </div>
              </div>
            </>
          )}


          {/* Order Details Modal */}
          {selectedOrder && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
              <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Order #{selectedOrder.orderNumber}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {selectedOrder.orderCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div className="flex justify-between gap-3">
                    <span className="shrink-0 text-slate-500">Service</span>
                    <span className="min-w-0 break-words font-bold text-slate-900 text-right">
                      {selectedOrder.serviceName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="shrink-0 text-slate-500">Target Link</span>
                    <span className="min-w-0 truncate font-semibold text-indigo-600">
                      {selectedOrder.link}
                    </span>
                  </div>
                  {selectedOrder.comments && (
                    <div className="rounded-xl border border-fuchsia-100 bg-fuchsia-50/50 p-3">
                      <div className="mb-1 font-bold text-fuchsia-900">
                        Custom Comments ({selectedOrder.comments.split(/\r?\n/).filter(Boolean).length})
                      </div>
                      <pre className="max-h-28 overflow-y-auto whitespace-pre-wrap font-sans text-[11px] text-slate-700">
                        {selectedOrder.comments}
                      </pre>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2 sm:p-3">
                    <div>
                      <div className="text-slate-400">Quantity</div>
                      <div className="font-bold text-slate-900">
                        {formatNumber(selectedOrder.quantity)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Start Count</div>
                      <div className="font-bold text-slate-900">
                        {formatNumber(selectedOrder.startCount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Remains</div>
                      <div className="font-bold text-slate-900">
                        {formatNumber(selectedOrder.remains)}
                      </div>
                    </div>
                  </div>

                  {selectedOrder.statusHistory &&
                    selectedOrder.statusHistory.length > 0 && (
                      <div>
                        <div className="mb-2 font-bold text-slate-700">
                          Status Timeline
                        </div>
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {selectedOrder.statusHistory.map((h, i) => (
                            <div
                              key={i}
                              className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-slate-800">
                                  {h.status}
                                </span>
                                <p className="break-words text-slate-500">{h.note}</p>
                              </div>
                              <span className="shrink-0 text-[10px] text-slate-400 whitespace-nowrap">
                                {formatDateTime(h.timestamp)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
