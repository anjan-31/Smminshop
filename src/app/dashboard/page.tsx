"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  ShoppingBag,
  CheckCircle2,
  Clock,
  PlusCircle,
  ArrowRight,
  LifeBuoy,
  Settings,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { AnalyticsChart } from "@/components/AnalyticsChart";
import { PlatformBadge } from "@/components/PlatformBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime, formatInr, formatNumber } from "@/lib/utils";

interface OverviewData {
  wallet: {
    balance: number;
    totalDeposited: number;
    totalSpent: number;
    totalRefunded: number;
  };
  stats: {
    totalOrders: number;
    completedOrders: number;
    pendingOrders: number;
    openTickets: number;
  };
  chartSeries: { date: string; orders: number; spend: number }[];
  recentOrders: {
    _id: string;
    orderNumber: number;
    serviceName: string;
    platform: string;
    quantity: number;
    totalPrice: number;
    status: string;
    createdAt: string;
  }[];
  recentTransactions: {
    _id: string;
    transactionId: string;
    type: string;
    amount: number;
    paymentMethod: string;
    status: string;
    description: string;
    createdAt: string;
  }[];
}

export default function UserDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell>
      {({ user, wallet }) => (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Welcome back, {user.name.split(" ")[0]}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Real-time wallet ledger, campaign velocity, and order tracking.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/dashboard/add-funds"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-xs hover:bg-slate-50"
              >
                <Wallet className="h-4 w-4 text-indigo-600" />
                Add Funds
              </Link>
              <Link
                href="/dashboard/new-order"
                className="inline-flex items-center gap-2 rounded-xl gradient-primary px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:opacity-95"
              >
                <PlusCircle className="h-4 w-4" />
                Quick New Order
              </Link>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl gradient-primary p-5 text-white shadow-md shadow-indigo-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-100">
                  Available Balance
                </span>
                <Wallet className="h-5 w-5 text-indigo-200" />
              </div>
              <div className="mt-2 text-2xl font-extrabold">
                {formatInr(data?.wallet.balance ?? wallet.balance)}
              </div>
              <div className="mt-2 text-[11px] text-indigo-100">
                Deposited: {formatInr(data?.wallet.totalDeposited ?? wallet.totalDeposited)}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Total Orders
                </span>
                <ShoppingBag className="h-5 w-5 text-indigo-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatNumber(data?.stats.totalOrders ?? 0)}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                Total Spent: {formatInr(data?.wallet.totalSpent ?? wallet.totalSpent)}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Completed Orders
                </span>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-emerald-600">
                {formatNumber(data?.stats.completedOrders ?? 0)}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                Refunded: {formatInr(data?.wallet.totalRefunded ?? wallet.totalRefunded)}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Active / Pending Orders
                </span>
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatNumber(data?.stats.pendingOrders ?? 0)}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                Open Tickets: {data?.stats.openTickets ?? 0}
              </div>
            </div>
          </div>

          {/* Analytics & Quick Actions */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    7-Day Order Spend Analytics
                  </h2>
                  <p className="text-xs text-slate-500">
                    Live database aggregation from your placed orders
                  </p>
                </div>
              </div>
              {loading ? (
                <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
              ) : (
                <AnalyticsChart
                  data={(data?.chartSeries || []).map((c) => ({
                    date: c.date,
                    orders: c.orders,
                    value: c.spend,
                  }))}
                  valueLabel="Order Spend"
                />
              )}
            </div>

            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="text-sm font-extrabold text-slate-900">
                  Quick Shortcuts
                </h2>
                <div className="mt-3 space-y-2.5">
                  <Link
                    href="/dashboard/new-order"
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <span className="inline-flex items-center gap-2">
                      <PlusCircle className="h-4 w-4 text-indigo-600" />
                      Place New SMM Order
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dashboard/add-funds"
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Wallet className="h-4 w-4 text-indigo-600" />
                      Deposit via UPI / QR
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dashboard/tickets"
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <span className="inline-flex items-center gap-2">
                      <LifeBuoy className="h-4 w-4 text-indigo-600" />
                      Support Tickets ({data?.stats.openTickets ?? 0} open)
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dashboard/settings"
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Settings className="h-4 w-4 text-indigo-600" />
                      Account & Alert Settings
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Orders & Transactions */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-extrabold text-slate-900">
                  Recent Orders
                </h2>
                <Link
                  href="/dashboard/orders"
                  className="text-xs font-bold text-indigo-600 hover:underline"
                >
                  View all
                </Link>
              </div>
              {!data || data.recentOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No orders placed yet
                  </p>
                  <Link
                    href="/dashboard/new-order"
                    className="mt-3 inline-block rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white"
                  >
                    Place Your First Order
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.recentOrders.map((ord) => (
                    <div
                      key={ord._id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-500">
                            #{ord.orderNumber}
                          </span>
                          <PlatformBadge platform={ord.platform} />
                        </div>
                        <div className="mt-1 truncate font-bold text-slate-900">
                          {ord.serviceName}
                        </div>
                        <div className="text-slate-500">
                          Qty: {formatNumber(ord.quantity)} ·{" "}
                          {formatDateTime(ord.createdAt)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-slate-900">
                          {formatInr(ord.totalPrice)}
                        </div>
                        <div className="mt-1">
                          <StatusBadge status={ord.status} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-extrabold text-slate-900">
                  Recent Transactions
                </h2>
                <Link
                  href="/dashboard/add-funds"
                  className="text-xs font-bold text-indigo-600 hover:underline"
                >
                  View ledger
                </Link>
              </div>
              {!data || data.recentTransactions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No transactions recorded yet
                  </p>
                  <Link
                    href="/dashboard/add-funds"
                    className="mt-3 inline-block rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700"
                  >
                    Add Funds via UPI
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.recentTransactions.map((txn) => (
                    <div
                      key={txn._id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-bold text-slate-500">
                          {txn.transactionId}
                        </div>
                        <div className="mt-0.5 truncate font-semibold text-slate-900">
                          {txn.description}
                        </div>
                        <div className="text-slate-500">
                          {txn.paymentMethod.toUpperCase()} ·{" "}
                          {formatDateTime(txn.createdAt)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-slate-900">
                          {txn.type === "order_debit" || txn.type === "admin_debit"
                            ? "-"
                            : "+"}
                          {formatInr(txn.amount)}
                        </div>
                        <div className="mt-1">
                          <StatusBadge status={txn.status} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
