"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  ShoppingBag,
  Wallet,
  Code2,
  LifeBuoy,
  Gift,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  Shield,
  CheckCheck,
  AlertTriangle,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { UserAvatar } from "./UserAvatar";
import { CurrencySwitcher } from "./CurrencySwitcher";
import { CurrencySelectModal } from "./CurrencySelectModal";
import { useCurrency } from "./CurrencyProvider";
import { CompletePhoneModal } from "./CompletePhoneModal";
import { InstagramFollowModal } from "./InstagramFollowModal";
import { YoutubeSubscribeModal } from "./YoutubeSubscribeModal";
import { formatDateTime, formatInr } from "@/lib/utils";
import { useToast } from "./ToastProvider";

export interface DashboardUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  phoneVerified?: boolean;
  avatarUrl?: string;
  hasGoogleLinked?: boolean;
  role: "user" | "admin";
  isVerified: boolean;
  referralCode: string;
  hasPassword: boolean;
  notificationPreferences: {
    emailOrders: boolean;
    emailTransactions: boolean;
    emailLowBalance: boolean;
  };
}

export interface DashboardWallet {
  balance: number;
  currency: string;
  totalDeposited: number;
  totalSpent: number;
  totalRefunded: number;
}

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export function DashboardShell({
  children,
}: {
  children: (ctx: {
    user: DashboardUser;
    wallet: DashboardWallet;
    refreshMe: () => Promise<void>;
  }) => React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();

  const { formatPrice } = useCurrency();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [igModalOpen, setIgModalOpen] = useState(false);
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [wallet, setWallet] = useState<DashboardWallet | null>(null);
  const [siteName, setSiteName] = useState("IND SMM");
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setUser(data.user);
      setWallet(data.wallet);
      setUnreadCount(data.unreadNotifications ?? 0);
      if (data.siteName) setSiteName(data.siteName);
    } catch {
      showToast("Could not verify session", "error");
    } finally {
      setLoading(false);
    }
  }, [router, showToast]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          router.push("/login");
          return null;
        }
        if (!res.ok) {
          showToast("Temporary connection issue. Please refresh.", "error");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        setUser(data.user);
        setWallet(data.wallet);
        setUnreadCount(data.unreadNotifications ?? 0);
        if (data.siteName) setSiteName(data.siteName);
      })
      .catch(() => {
        if (active) showToast("Could not verify session", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router, showToast]);

  async function openNotifications() {
    setNotifOpen((prev) => !prev);
    if (!notifOpen) {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount ?? 0);
      } catch {
        // ignore
      }
    }
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    showToast("Signed out", "info");
    router.push("/login");
  }

  const navItems = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/new-order", label: "New Order", icon: PlusCircle },
    { href: "/dashboard/orders", label: "Order History", icon: ShoppingBag },
    { href: "/dashboard/add-funds", label: "Add Funds", icon: Wallet },
    { href: "/dashboard/api", label: "Reseller API", icon: Code2 },
    { href: "/dashboard/tickets", label: "Support Tickets", icon: LifeBuoy },
    { href: "/dashboard/referrals", label: "Referrals", icon: Gift },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ];

  if (loading || !user || !wallet) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#100D1C]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#8B5CF6]/25 border-t-[#8B5CF6]" />
          <p className="text-sm font-medium text-[#A1A1BC]">
            Loading your workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#0B0914]/70 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-[#A78BFA]/15 bg-[#100D1C] text-[#F8FAFC] flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo alt={siteName} size="md" variant="dark-bg" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-[#A1A1BC] hover:bg-white/[0.08] hover:text-[#F8FAFC] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-4 mt-4 rounded-2xl border border-[#A78BFA]/30 bg-gradient-to-br from-[#8B5CF6] via-[#7C3AED] to-[#5B21B6] p-4 text-[#F8FAFC] shadow-[0_14px_30px_-10px_rgba(139,92,246,0.6)]">
          <div className="text-[11px] font-medium text-violet-100/90">
            Available Wallet
          </div>
          <div className="mt-0.5 font-mono text-2xl font-extrabold">
            {formatPrice(wallet.balance)}
          </div>
          <Link
            href="/dashboard/add-funds"
            className="mt-3 block rounded-xl bg-white/15 px-3 py-1.5 text-center text-xs font-bold text-[#F8FAFC] backdrop-blur transition hover:bg-white/25"
          >
            + Add Funds (UPI)
          </Link>
        </div>

        <nav className="mt-5 flex-1 space-y-1 px-3 overflow-y-auto">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#8B5CF6]/20 text-[#F8FAFC] shadow-[inset_0_0_0_1px_rgba(167,139,250,0.3)]"
                    : "text-[#A8A6C2] hover:bg-[#191629] hover:text-[#F8FAFC]"
                }`}
              >
                <item.icon
                  className={`h-4 w-4 ${
                    active ? "text-[#A78BFA]" : "text-[#7F7C99]"
                  }`}
                />
                {item.label}
              </Link>
            );
          })}

          {user.role === "admin" && (
            <Link
              href="/admin"
              className="mt-3 flex items-center gap-3 rounded-xl border border-[#A78BFA]/30 bg-[#8B5CF6]/15 px-3.5 py-2.5 text-sm font-bold text-[#DDD6FE] transition hover:bg-[#8B5CF6]/25"
            >
              <Shield className="h-4 w-4 text-[#A78BFA]" />
              Admin Console
            </Link>
          )}
        </nav>

        <div className="border-t border-white/[0.08] p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#A78BFA]/15 bg-[#191629]/95 px-4 py-3 text-[#F8FAFC] backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="shrink-0 rounded-xl border border-white/[0.12] bg-[#100D1C] p-2 text-[#F8FAFC] hover:border-[#8B5CF6]/60 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 sm:hidden">
              <div className="text-[11px] font-medium text-[#A1A1BC]">Wallet</div>
              <div className="truncate font-mono text-sm font-extrabold text-[#F8FAFC]">
                {formatPrice(wallet.balance)}
              </div>
            </div>
            <Link
              href="/dashboard/settings"
              className="hidden min-w-0 items-center gap-2.5 sm:flex group"
            >
              <UserAvatar src={user.avatarUrl} name={user.name} size="sm" />
              <div className="min-w-0">
                <div className="text-xs text-[#9C9AB8]">Signed in as</div>
                <div className="truncate text-sm font-bold text-[#F8FAFC] group-hover:text-[#A78BFA]">
                  {user.name}
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <CurrencySwitcher compact />
            <Link
              href="/services"
              className="hidden rounded-xl border border-white/[0.12] bg-[#100D1C] px-3 py-1.5 text-xs font-semibold text-[#DDD6FE] transition hover:border-[#8B5CF6]/60 hover:text-[#F8FAFC] sm:inline-flex"
            >
              Services List
            </Link>

            <Link
              href="/dashboard/settings"
              aria-label="Account profile & settings"
              className="shrink-0 rounded-full ring-1 ring-[#A78BFA]/30 hover:ring-[#8B5CF6] transition sm:hidden"
            >
              <UserAvatar src={user.avatarUrl} name={user.name} size="sm" />
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={openNotifications}
                className="relative rounded-xl border border-white/[0.12] bg-[#100D1C] p-2 text-[#DDD6FE] transition hover:border-[#8B5CF6]/60 hover:text-[#F8FAFC]"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-80 sm:w-80 rounded-2xl border border-[#A78BFA]/20 bg-[#191629] p-3 text-[#F8FAFC] shadow-2xl z-50">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <span className="text-xs font-bold text-[#F8FAFC]">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A78BFA] hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#9C9AB8]">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`rounded-xl p-2.5 text-xs ${
                            n.isRead
                              ? "bg-[#100D1C]/70"
                              : "border border-[#8B5CF6]/30 bg-[#8B5CF6]/15"
                          }`}
                        >
                          <div className="font-bold text-[#F8FAFC]">{n.title}</div>
                          <p className="mt-0.5 text-[#B4B2CC]">{n.message}</p>
                          <div className="mt-1 text-[10px] text-[#7F7C99]">
                            {formatDateTime(n.createdAt)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {!user.isVerified && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 sm:px-6 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Your email address is not verified yet.
            </span>
            <Link
              href="/dashboard/settings"
              className="font-bold text-amber-900 underline"
            >
              Verify Email in Settings
            </Link>
          </div>
        )}

        <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto text-slate-900">
          {!user.phone && (
            <CompletePhoneModal
              userEmail={user.email}
              onPhoneSaved={loadMe}
            />
          )}
          <CurrencySelectModal
            userId={user.id}
            waitForPhone={!user.phone}
          />
          <InstagramFollowModal
            waitForPhone={!user.phone}
            onWalletCredited={loadMe}
            onOpenChange={setIgModalOpen}
          />
          <YoutubeSubscribeModal
            waitForPhone={!user.phone}
            waitForOtherModal={igModalOpen}
            onWalletCredited={loadMe}
          />
          {children({ user, wallet, refreshMe: loadMe })}
        </main>
      </div>
    </div>
  );
}
