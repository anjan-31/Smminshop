"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Layers,
  Server,
  ShoppingBag,
  Sparkles,
  CreditCard,
  Tag,
  LifeBuoy,
  Settings,
  BarChart3,
  Activity,
  PlusCircle,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { UserAvatar } from "./UserAvatar";
import { useToast } from "./ToastProvider";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminAvatar, setAdminAvatar] = useState("");

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          router.push("/login");
          return;
        }
        if (!res.ok) {
          showToast("Temporary server error verifying admin session.", "error");
          return;
        }
        const data = await res.json();
        if (data?.user?.role !== "admin") {
          router.push("/dashboard");
          return;
        }
        setAdminEmail(data.user.email);
        setAdminName(data.user.name || "");
        setAdminAvatar(data.user.avatarUrl || "");
        setAuthorized(true);
      })
      .catch(() => showToast("Network error verifying admin session.", "error"));
  }, [router, showToast]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    showToast("Signed out", "info");
    router.push("/login");
  }

  const nav = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/users", label: "Users & Wallets", icon: Users },
    { href: "/admin/services", label: "Services & Categories", icon: Layers },
    { href: "/admin/smart-combo", label: "Smart Combo", icon: Sparkles },
    { href: "/admin/providers", label: "SMM Providers", icon: Server },
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
    { href: "/dashboard/new-order", label: "Place New Order", icon: PlusCircle },
    { href: "/admin/payments", label: "Payments Ledger", icon: CreditCard },
    { href: "/admin/coupons", label: "Coupons", icon: Tag },
    { href: "/admin/tickets", label: "Support Tickets", icon: LifeBuoy },
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/admin/traffic", label: "Live Traffic", icon: Activity },
    { href: "/admin/reports", label: "Reports & Audit", icon: BarChart3 },
  ];

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {adminAvatar ? (
              <UserAvatar
                src={adminAvatar}
                name={adminName || adminEmail}
                size="sm"
                className="border-slate-700"
              />
            ) : (
              <BrandLogo alt="IND SMM Admin" size="sm" variant="dark-bg" showText={false} />
            )}
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-white">
                IND <span className="text-amber-400">SMM</span> Admin
              </div>
              <div className="text-[10px] text-sky-300 truncate max-w-[110px]">
                {adminEmail}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {nav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3 space-y-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            User Dashboard
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-bold text-rose-400 hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden"
            aria-label="Open admin menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 truncate text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
            IndSmm Executive Control
          </div>
          <Link
            href="/services"
            className="shrink-0 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Public Catalog
          </Link>
        </header>

        <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto text-slate-900">
          {children}
        </main>
      </div>
    </div>
  );
}
