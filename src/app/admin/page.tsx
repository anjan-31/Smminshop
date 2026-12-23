"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  IndianRupee,
  ShoppingBag,
  Clock,
  CheckCircle2,
  LifeBuoy,
  Wallet,
  Layers,
  Server,
  Tag,
  Gift,
  Settings,
  Activity,
  UserCheck,
  UserX,
  BadgeCheck,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AnalyticsChart } from "@/components/AnalyticsChart";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime, formatInr, formatNumber } from "@/lib/utils";

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    activeUsers: number;
    blockedUsers: number;
    verifiedUsers: number;
    totalWalletBalance: number;
    totalServices: number;
    activeServices: number;
    pausedServices: number;
    totalCategories: number;
    totalProviders: number;
    activeProviders: number;
    totalProviderBalance: number;
    totalOrders: number;
    completedOrders: number;
    pendingOrders: number;
    openTickets: number;
    activeCoupons: number;
    instagramClaimsCount: number;
    youtubeClaimsCount?: number;
    activeVisitors5m?: number;
    trafficViews24h?: number;
    totalRevenue: number;
    totalDeposits: number;
  };
  chartSeries: { date: string; orders: number; revenue: number }[];
  recentOrders: {
    _id: string;
    orderNumber: number;
    serviceName: string;
    totalPrice: number;
    status: string;
    userId?: { name: string; email: string };
    createdAt: string;
  }[];
  recentTransactions: {
    _id: string;
    transactionId: string;
    type: string;
    amount: number;
    status: string;
    paymentMethod: string;
    userId?: { name: string; email: string };
    createdAt: string;
  }[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => setData(d));
  }, []);

  const stats = data?.stats;

  const kpiCards = [
    {
      label: "Total Users",
      val: formatNumber(stats?.totalUsers ?? 0),
      sub: `${formatNumber(stats?.activeUsers ?? 0)} active · ${formatNumber(stats?.blockedUsers ?? 0)} blocked`,
      href: "/admin/users",
      icon: Users,
      accent: "text-indigo-700",
    },
    {
      label: "Active Users",
      val: formatNumber(stats?.activeUsers ?? 0),
      sub: "Verified & unblocked accounts",
      href: "/admin/users",
      icon: UserCheck,
      accent: "text-emerald-700",
    },
    {
      label: "Blocked Users",
      val: formatNumber(stats?.blockedUsers ?? 0),
      sub: "Restricted accounts",
      href: "/admin/users",
      icon: UserX,
      accent: "text-rose-700",
    },
    {
      label: "Verified Users",
      val: formatNumber(stats?.verifiedUsers ?? 0),
      sub: "Email / phone verified",
      href: "/admin/users",
      icon: BadgeCheck,
      accent: "text-blue-700",
    },
    {
      label: "User Wallets Held",
      val: formatInr(stats?.totalWalletBalance ?? 0),
      sub: "Add / deduct user balance",
      href: "/admin/users",
      icon: Wallet,
      accent: "text-emerald-700",
    },
    {
      label: "Services / Categories",
      val: `${formatNumber(stats?.activeServices ?? 0)} / ${formatNumber(stats?.totalServices ?? 0)}`,
      sub: `${formatNumber(stats?.totalCategories ?? 0)} categories · ${formatNumber(stats?.pausedServices ?? 0)} paused`,
      href: "/admin/services",
      icon: Layers,
      accent: "text-blue-700",
    },
    {
      label: "SMM Providers",
      val: `${formatNumber(stats?.activeProviders ?? 0)} / ${formatNumber(stats?.totalProviders ?? 0)}`,
      sub: `API Balance: ${formatInr(stats?.totalProviderBalance ?? 0)}`,
      href: "/admin/providers",
      icon: Server,
      accent: "text-slate-900",
    },
    {
      label: "Order Revenue",
      val: formatInr(stats?.totalRevenue ?? 0),
      sub: `${formatNumber(stats?.totalOrders ?? 0)} total orders`,
      href: "/admin/orders",
      icon: IndianRupee,
      accent: "text-emerald-700",
    },
    {
      label: "Verified Deposits",
      val: formatInr(stats?.totalDeposits ?? 0),
      sub: "Razorpay / UPI ledger",
      href: "/admin/payments",
      icon: IndianRupee,
      accent: "text-indigo-700",
    },
    {
      label: "Total Orders",
      val: formatNumber(stats?.totalOrders ?? 0),
      sub: `${formatNumber(stats?.completedOrders ?? 0)} completed · ${formatNumber(stats?.pendingOrders ?? 0)} pending`,
      href: "/admin/orders",
      icon: ShoppingBag,
      accent: "text-slate-900",
    },
    {
      label: "Pending Orders",
      val: formatNumber(stats?.pendingOrders ?? 0),
      sub: `${formatNumber(stats?.completedOrders ?? 0)} completed`,
      href: "/admin/orders",
      icon: Clock,
      accent: "text-amber-700",
    },
    {
      label: "Support Tickets",
      val: formatNumber(stats?.openTickets ?? 0),
      sub: "Open / awaiting reply",
      href: "/admin/tickets",
      icon: stats?.openTickets ? LifeBuoy : CheckCircle2,
      accent: stats?.openTickets ? "text-rose-700" : "text-emerald-700",
    },
    {
      label: "Active Coupons",
      val: formatNumber(stats?.activeCoupons ?? 0),
      sub: "Discount & promo codes",
      href: "/admin/coupons",
      icon: Tag,
      accent: "text-slate-900",
    },
    {
      label: "IG Follow Claims",
      val: formatNumber(stats?.instagramClaimsCount ?? 0),
      sub: "@indsmm.shop ₹5 rewards",
      href: "/admin/reports",
      icon: Gift,
      accent: "text-[#9d174d]",
    },
    {
      label: "YT Sub Claims",
      val: formatNumber(stats?.youtubeClaimsCount ?? 0),
      sub: "@AnjanZV ₹5 rewards",
      href: "/admin/reports",
      icon: Gift,
      accent: "text-red-700",
    },
    {
      label: "Live Traffic (5m)",
      val: formatNumber(stats?.activeVisitors5m ?? 0),
      sub: `${formatNumber(stats?.trafficViews24h ?? 0)} views (24h)`,
      href: "/admin/traffic",
      icon: Activity,
      accent: "text-emerald-700",
    },
  ];

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Platform Executive Control
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Complete A-to-Z live metrics across users, balances, services,
              providers, orders, payments, and promos.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Users className="h-3.5 w-3.5 text-indigo-600" />
              Users &amp; Wallets
            </Link>
            <Link
              href="/admin/services"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Layers className="h-3.5 w-3.5 text-blue-600" />
              Services
            </Link>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-600" />
              Orders
            </Link>
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-3.5 py-2 text-xs font-bold text-white"
            >
              <Settings className="h-3.5 w-3.5" />
              Settings
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-4">
          {kpiCards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 group-hover:text-indigo-700">
                  {card.label}
                </span>
                <card.icon className={`h-4 w-4 ${card.accent}`} />
              </div>
              <div className={`mt-2 text-xl font-extrabold ${card.accent}`}>
                {card.val}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{card.sub}</div>
            </Link>
          ))}
        </div>

        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900 mb-3">
            14-Day Platform Order Revenue
          </h2>
          <AnalyticsChart
            data={(data?.chartSeries || []).map((c) => ({
              date: c.date,
              orders: c.orders,
              value: c.revenue,
            }))}
            valueLabel="Revenue"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900">
                Recent Orders
              </h2>
              <Link
                href="/admin/orders"
                className="shrink-0 text-xs font-bold text-indigo-600"
              >
                All orders
              </Link>
            </div>
            <div className="space-y-2.5">
              {(data?.recentOrders || []).map((o) => (
                <div
                  key={o._id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      #{o.orderNumber} · {o.serviceName}
                    </div>
                    <div className="truncate text-slate-500">
                      {o.userId?.email || "User"} · {formatDateTime(o.createdAt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <div className="font-extrabold text-slate-900">
                      {formatInr(o.totalPrice)}
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900">
                Recent Transactions
              </h2>
              <Link
                href="/admin/payments"
                className="shrink-0 text-xs font-bold text-indigo-600"
              >
                All payments
              </Link>
            </div>
            <div className="space-y-2.5">
              {(data?.recentTransactions || []).map((t) => (
                <div
                  key={t._id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono font-bold text-slate-800">
                      {t.transactionId} ({t.type})
                    </div>
                    <div className="text-slate-500 truncate">
                      {t.userId?.email || "User"} · {formatDateTime(t.createdAt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <div className="font-extrabold text-slate-900">
                      {formatInr(t.amount)}
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
