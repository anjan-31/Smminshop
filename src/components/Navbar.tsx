"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LayoutDashboard, ArrowUpRight, Shield } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { UserAvatar } from "./UserAvatar";
import { CurrencySwitcher } from "./CurrencySwitcher";

interface NavAuthUser {
  role: "user" | "admin";
  name?: string;
  avatarUrl?: string;
}

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/reseller-smm-panel", label: "API" },
  { href: "/blog", label: "Blog" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Support" },
];

export function Navbar({ siteName = "SMMin" }: { siteName?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [authUser, setAuthUser] = useState<NavAuthUser | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me?soft=1", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user?.role) {
          setAuthUser({
            role: data.user.role,
            name: data.user.name,
            avatarUrl: data.user.avatarUrl,
          });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-[#8B5CF6] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#F8FAFC] focus:shadow-lg"
      >
        Skip to main content
      </a>
      <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-[#A78BFA]/15 bg-[#100D1C]/88 backdrop-blur-xl shadow-[0_8px_32px_-12px_rgba(0,0,0,0.65)]"
          : "border-b border-white/[0.06] bg-[#100D1C]/65 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-[#8B5CF6]"
        >
          <BrandLogo
            alt={`${siteName} — India's Growth Partner`}
            size="md"
            variant="dark-bg"
          />
          <span className="hidden items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#10B981] xl:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
            Live INR
          </span>
        </Link>

        {/* Center Floating Pill Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-[#191629]/85 p-1.5 shadow-inner shadow-black/25 lg:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname?.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-[#8B5CF6]/20 text-[#F8FAFC] shadow-[inset_0_0_0_1px_rgba(167,139,250,0.35)]"
                    : "text-[#B4B2CC] hover:bg-white/[0.05] hover:text-[#F8FAFC]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <CurrencySwitcher />
          {authUser ? (
            <>
              {authUser.role === "admin" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#A78BFA]/30 bg-[#8B5CF6]/10 px-3.5 py-2 text-[13px] font-semibold text-[#A78BFA] transition hover:bg-[#8B5CF6]/20 hover:text-[#F8FAFC]"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className="smm-btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold"
              >
                {authUser.avatarUrl ? (
                  <UserAvatar
                    src={authUser.avatarUrl}
                    name={authUser.name}
                    size="xs"
                    className="border-white/40"
                  />
                ) : (
                  <LayoutDashboard className="h-4 w-4" />
                )}
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-4 py-2 text-[13px] font-medium text-[#D1CFE4] transition hover:bg-white/[0.06] hover:text-[#F8FAFC]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="smm-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[13px] font-semibold"
              >
                Start Free
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <CurrencySwitcher compact />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#191629] text-[#F8FAFC] transition hover:border-[#8B5CF6]/50"
            aria-label={open ? "Close main menu" : "Open main menu"}
            aria-expanded={open}
            aria-controls="mobile-main-menu"
          >
            {open ? (
              <X aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Menu aria-hidden="true" className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div
          id="mobile-main-menu"
          className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-[#A78BFA]/15 bg-[#100D1C]/98 px-4 py-5 backdrop-blur-2xl lg:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#8B5CF6]/20 text-[#F8FAFC] border border-[#A78BFA]/30"
                      : "text-[#C4C2D8] hover:bg-[#191629] hover:text-[#F8FAFC]"
                  }`}
                >
                  {item.label}
                  <ArrowUpRight className="h-4 w-4 text-[#A78BFA]/60" />
                </Link>
              );
            })}
            <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-white/[0.08] pt-4 sm:grid-cols-2">
              {authUser ? (
                <>
                  {authUser.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#A78BFA]/30 bg-[#8B5CF6]/10 px-4 py-3 text-sm font-semibold text-[#A78BFA]"
                    >
                      <Shield className="h-4 w-4" />
                      Admin Panel
                    </Link>
                  )}
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="smm-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
                  >
                    {authUser.avatarUrl && (
                      <UserAvatar
                        src={authUser.avatarUrl}
                        name={authUser.name}
                        size="xs"
                        className="border-white/40"
                      />
                    )}
                    Open Dashboard
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-white/[0.12] bg-[#191629] px-4 py-3 text-center text-sm font-semibold text-[#F8FAFC]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="smm-btn-primary rounded-xl px-4 py-3 text-center text-sm font-semibold"
                  >
                    Start Free
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
    </>
  );
}
