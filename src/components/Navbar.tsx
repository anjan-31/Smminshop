"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, LayoutDashboard, ArrowRight } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { UserAvatar } from "./UserAvatar";

interface NavAuthUser {
  role: "user" | "admin";
  name?: string;
  avatarUrl?: string;
}

export function Navbar({
  siteName = "IND SMM",
}: {
  siteName?: string;
}) {
  const [open, setOpen] = useState(false);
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

  const navLinks = [
    { href: "/services", label: "Services" },
    { href: "/pricing", label: "Pricing" },
    { href: "/blog", label: "Blog" },
    { href: "/faq", label: "FAQ" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 group">
          <BrandLogo alt={`${siteName} — India's Social Media Growth Partner`} size="md" />
          <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 sm:inline-block">
            India&apos;s Growth Partner
          </span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {authUser ? (
            <>
              {authUser.role === "admin" && (
                <Link
                  href="/admin"
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  Admin Panel
                </Link>
              )}
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl gradient-primary px-3.5 py-1.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-95"
              >
                {authUser.avatarUrl ? (
                  <UserAvatar
                    src={authUser.avatarUrl}
                    name={authUser.name}
                    size="xs"
                    className="border-white/50"
                  />
                ) : (
                  <LayoutDashboard className="w-4 h-4" />
                )}
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-95"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label={open ? "Close main menu" : "Open main menu"}
          aria-expanded={open}
          aria-controls="mobile-main-menu"
        >
          {open ? <X aria-hidden="true" className="h-6 w-6" /> : <Menu aria-hidden="true" className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div
          id="mobile-main-menu"
          className="max-h-[calc(100dvh-4.25rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 lg:hidden"
        >
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
              {authUser ? (
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl gradient-primary px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  {authUser.avatarUrl && (
                    <UserAvatar
                      src={authUser.avatarUrl}
                      name={authUser.name}
                      size="xs"
                      className="border-white/50"
                    />
                  )}
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="rounded-xl gradient-primary px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Get Started Free
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
