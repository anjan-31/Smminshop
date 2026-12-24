"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Search, Wallet } from "lucide-react";
import { AdminPagination } from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime, formatInr } from "@/lib/utils";

interface TxnRow {
  _id: string;
  transactionId: string;
  type: string;
  amount: number;
  feeAmount?: number;
  bonusAmount: number;
  paymentMethod: string;
  status: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  description: string;
  userId?: { name: string; email: string };
  createdAt: string;
}

export default function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [txns, setTxns] = useState<TxnRow[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const loadTxns = useCallback(async () => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("q", search.trim());
    if (typeFilter !== "all") p.set("type", typeFilter);
    if (statusFilter !== "all") p.set("status", statusFilter);
    p.set("page", String(page));

    const res = await fetch(`/api/admin/payments?${p.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const d = await res.json();
    setTxns(d.transactions || []);
    if (d.pagination) setPagination(d.pagination);
  }, [search, typeFilter, statusFilter, page]);

  useEffect(() => {
    let active = true;
    const p = new URLSearchParams();
    if (search.trim()) p.set("q", search.trim());
    if (typeFilter !== "all") p.set("type", typeFilter);
    if (statusFilter !== "all") p.set("status", statusFilter);
    p.set("page", String(page));

    fetch(`/api/admin/payments?${p.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setTxns(d.transactions || []);
        if (d.pagination) setPagination(d.pagination);
      });
    return () => {
      active = false;
    };
  }, [search, typeFilter, statusFilter, page]);

  async function handleApproveDeposit(t: TxnRow) {
    const userLabel = t.userId?.email || t.userId?.name || "this user";
    if (
      !confirm(
        `Approve deposit ${t.transactionId} (${formatInr(t.amount)}) and credit wallet for ${userLabel}?`
      )
    ) {
      return;
    }
    setApprovingId(t._id);
    try {
      const res = await fetch(`/api/admin/payments/${t._id}/approve`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Unable to approve payment", "error");
        return;
      }
      showToast(data.message || "Payment approved and wallet credited!", "success");
      await loadTxns();
    } catch {
      showToast("Network error while approving payment.", "error");
    } finally {
      setApprovingId(null);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Payments &amp; Wallet Ledger
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Inspect Razorpay deposits, order debits, refunds, promos, and
              admin wallet adjustments.
            </p>
          </div>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white"
          >
            <Wallet className="h-4 w-4" />
            Manual Credit / Deduct User Balance
          </Link>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative w-full sm:flex-1 sm:min-w-[240px] max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search TXN ID, Razorpay ref, email, or description..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-xs outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold"
          >
            <option value="all">All Types</option>
            <option value="deposit">Deposits</option>
            <option value="order_debit">Order Debits</option>
            <option value="order_refund">Refunds</option>
            <option value="admin_credit">Admin Credits</option>
            <option value="admin_debit">Admin Debits</option>
            <option value="referral_bonus">Referral Bonuses</option>
            <option value="promo_bonus">Instagram / Promo Bonuses</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Type / Description</th>
                  <th className="px-4 py-3">Razorpay Ref</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {txns.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      No matching transactions found.
                    </td>
                  </tr>
                )}
                {txns.map((t) => (
                  <tr key={t._id}>
                    <td className="px-4 py-3 font-mono font-bold text-slate-700 whitespace-nowrap">
                      {t.transactionId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">
                        {t.userId?.name || "User"}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {t.userId?.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {t.description}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {t.type} · {t.paymentMethod.toUpperCase()}
                      </div>
                    </td>
                    <td className="px-4 py-3 break-all font-mono text-[11px] text-slate-500">
                      {t.razorpayPaymentId || t.razorpayOrderId || "—"}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">
                      {formatInr(t.amount)}
                      {(t.feeAmount || 0) > 0 && (
                        <div className="text-[10px] font-medium text-rose-600">
                          Fee -{formatInr(t.feeAmount || 0)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {t.type === "deposit" &&
                      (t.status === "pending" || t.status === "failed") ? (
                        <button
                          type="button"
                          disabled={approvingId === t._id}
                          onClick={() => handleApproveDeposit(t)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {approvingId === t._id ? "Approving..." : "Approve"}
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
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
            label="transactions"
            onPageChange={setPage}
          />
        </div>
      </div>
    </AdminShell>
  );
}
