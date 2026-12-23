"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, RefreshCw, Edit2, Send, X, PlusCircle } from "lucide-react";
import { AdminPagination } from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime, formatInr, formatNumber } from "@/lib/utils";

interface AdminOrderRow {
  _id: string;
  orderNumber: number;
  serviceName: string;
  platform: string;
  link: string;
  quantity: number;
  totalPrice: number;
  status: string;
  startCount: number;
  remains: number;
  providerOrderId?: string;
  providerSyncError?: string;
  awaitingProviderFunds?: boolean;
  providerSubOrders?: Array<{
    providerServiceId: string;
    quantity: number;
    label?: string;
    providerOrderId: string;
    error?: string;
  }>;
  refillStatus: string;
  userId?: { name: string; email: string };
  providerId?: { name: string };
  createdAt: string;
}

const STATUSES = [
  "Pending",
  "Processing",
  "In Progress",
  "Completed",
  "Partial",
  "Cancelled",
  "Refunded",
];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [syncingAll, setSyncingAll] = useState(false);

  const [editOrder, setEditOrder] = useState<AdminOrderRow | null>(null);
  const [nextStatus, setNextStatus] = useState("Processing");
  const [startCount, setStartCount] = useState("0");
  const [remains, setRemains] = useState("0");
  const [note, setNote] = useState("");

  const loadOrders = useCallback(async () => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("q", search.trim());
    if (statusFilter !== "All") p.set("status", statusFilter);
    p.set("page", String(page));
    const res = await fetch(`/api/admin/orders?${p.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
      if (data.pagination) setPagination(data.pagination);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    let active = true;
    const p = new URLSearchParams();
    if (search.trim()) p.set("q", search.trim());
    if (statusFilter !== "All") p.set("status", statusFilter);
    p.set("page", String(page));
    fetch(`/api/admin/orders?${p.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setOrders(d.orders || []);
        if (d.pagination) setPagination(d.pagination);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter, page]);

  async function syncAll() {
    setSyncingAll(true);
    try {
      const res = await fetch("/api/admin/orders/sync", { method: "POST" });
      const data = await res.json();
      showToast(data.message || "Synced!", "success");
      loadOrders();
    } finally {
      setSyncingAll(false);
    }
  }

  async function orderAction(id: string, action: "sync" | "forward") {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || `Failed to ${action}`, "error");
      return;
    }
    showToast(data.message || `Order ${action}ed`, "success");
    loadOrders();
  }

  async function saveOrderUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editOrder) return;
    const res = await fetch(`/api/admin/orders/${editOrder._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        startCount: Number(startCount),
        remains: Number(remains),
        note,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to update order", "error");
      return;
    }
    showToast("Order updated", "success");
    setEditOrder(null);
    loadOrders();
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Order Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Update statuses (with automatic wallet refunds on Cancelled,
              Refunded, or Partial), or sync with upstream providers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/new-order"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              <PlusCircle className="h-4 w-4" />
              Place New Order
            </Link>
            <button
              type="button"
              disabled={syncingAll}
              onClick={syncAll}
              className="inline-flex items-center gap-2 rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white"
            >
              <RefreshCw className={`h-4 w-4 ${syncingAll ? "animate-spin" : ""}`} />
              {syncingAll ? "Syncing..." : "Sync Active Provider Orders"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative w-full sm:flex-1 sm:min-w-[240px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search order #, service, link, or provider ID..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Mobile single-screen list - all current page orders, no slide */}
        <div className="md:hidden space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No matching orders found.
            </div>
          ) : (
            orders.map((o) => (
              <div
                key={o._id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-bold text-slate-900">
                      #{o.orderNumber}
                    </span>
                    {o.awaitingProviderFunds ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                        Waiting API Funds
                      </span>
                    ) : o.providerOrderId ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        Provider Order
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Manual
                      </span>
                    )}
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <div className="mt-2 break-words font-bold text-slate-900 text-sm">
                  {o.serviceName}
                </div>
                <div className="mt-1 truncate text-xs text-indigo-600">{o.link}</div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {o.userId?.name || "User"} · {o.userId?.email}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>Qty: {formatNumber(o.quantity)}</span>
                  <span>Remains: {formatNumber(o.remains)}</span>
                  <span className="font-extrabold text-slate-900">
                    {formatInr(o.totalPrice)}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {formatDateTime(o.createdAt)}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditOrder(o);
                      setNextStatus(o.status);
                      setStartCount(String(o.startCount));
                      setRemains(String(o.remains));
                      setNote("");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Edit2 className="h-3 w-3" />
                    Edit Status
                  </button>
                  {o.providerOrderId ? (
                    <button
                      type="button"
                      onClick={() => orderAction(o._id, "sync")}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Sync
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => orderAction(o._id, "forward")}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Send className="h-3 w-3" />
                      Forward
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Service & Link</th>
                  <th className="px-4 py-3">Qty / Rem</th>
                  <th className="px-4 py-3">Charge</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-slate-900">
                        #{o.orderNumber}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {formatDateTime(o.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-800">
                        {o.userId?.name || "User"}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {o.userId?.email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 max-w-[200px] sm:max-w-xs">
                      <div className="font-bold text-slate-900 truncate">
                        {o.serviceName}
                      </div>
                      <div className="truncate text-indigo-600">{o.link}</div>
                      {o.providerOrderId && (
                        <div className="text-[10px] text-slate-500">
                          Provider #{o.providerOrderId}
                        </div>
                      )}
                      {o.providerSubOrders && o.providerSubOrders.length > 0 && (
                        <div className="text-[10px] text-indigo-600">
                          Combo:{" "}
                          {o.providerSubOrders.filter((s) => s.providerOrderId).length}/
                          {o.providerSubOrders.length} placed
                        </div>
                      )}
                      {o.awaitingProviderFunds && (
                        <div className="mt-0.5 inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                          Waiting API Funds (Auto-Retry)
                        </div>
                      )}
                      {o.providerSyncError && (
                        <div className="text-[10px] text-rose-600">
                          {o.providerSyncError}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {formatNumber(o.quantity)} / {formatNumber(o.remains)}
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-slate-900">
                      {formatInr(o.totalPrice)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditOrder(o);
                            setNextStatus(o.status);
                            setStartCount(String(o.startCount));
                            setRemains(String(o.remains));
                            setNote("");
                          }}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                          title="Edit status"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {o.providerOrderId ? (
                          <button
                            type="button"
                            onClick={() => orderAction(o._id, "sync")}
                            className="rounded-lg border border-indigo-200 p-1.5 text-indigo-700 hover:bg-indigo-50"
                            title="Sync from provider"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => orderAction(o._id, "forward")}
                            className="rounded-lg border border-emerald-200 p-1.5 text-emerald-700 hover:bg-emerald-50"
                            title="Forward to mapped provider"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            label="orders"
            onPageChange={setPage}
          />
        </div>

        {editOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
            <form
              onSubmit={saveOrderUpdate}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  Update Order #{editOrder.orderNumber}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditOrder(null)}
                  className="shrink-0 p-1 text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  Setting Cancelled, Refunded, or Partial automatically refunds
                  unfulfilled balance to user&apos;s wallet.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Start Count
                  </label>
                  <input
                    type="number"
                    value={startCount}
                    onChange={(e) => setStartCount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Remains</label>
                  <input
                    type="number"
                    value={remains}
                    onChange={(e) => setRemains(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Timeline Note (Optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl gradient-primary py-3 text-xs font-bold text-white"
              >
                Save Order Status
              </button>
            </form>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
