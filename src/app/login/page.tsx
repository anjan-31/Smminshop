"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, ArrowRight, AlertCircle } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Navbar } from "@/components/Navbar";
import { useToast } from "@/components/ToastProvider";
import { trackEvent } from "@/lib/analytics";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const nextUrl = searchParams.get("next") || "";
  const urlError = searchParams.get("error") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(true);
  const [errorMsg, setErrorMsg] = useState(urlError);

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.googleAuthEnabled === "boolean") {
          setGoogleEnabled(d.googleAuthEnabled);
        }
      })
      .catch(() => undefined);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Invalid credentials");
        return;
      }
      showToast("Signed in successfully!", "success");
      trackEvent("login", { method: "password" });
      const dest =
        nextUrl && nextUrl.startsWith("/")
          ? nextUrl
          : data.user?.role === "admin"
          ? "/admin"
          : "/dashboard";
      router.push(dest);
      router.refresh();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-[#A78BFA]/20 bg-[#191629]/90 p-6 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:p-9">
      <div className="text-center">
        <div className="flex justify-center">
          <BrandLogo size="lg" variant="dark-bg" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
          Welcome Back
        </h1>
        <p className="mt-1.5 text-sm text-[#9C9AB8]">
          Sign in to manage orders, wallet funds, and Reseller API.
        </p>
      </div>

      {errorMsg && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs font-medium text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {googleEnabled && (
        <div className="mt-6">
          <a
            href="/api/auth/google"
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.12] bg-[#100D1C] px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#A78BFA]/50 hover:bg-[#211D35]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </a>
          <div className="relative my-5 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/[0.08]" />
            </div>
            <span className="relative bg-[#191629] px-3 text-xs font-medium text-[#8E8BA8]">
              or sign in with email
            </span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-semibold text-[#C4C2D8]"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F7C99]" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-10 pr-4 py-2.5 text-sm text-[#F8FAFC] placeholder-[#6B6885] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-xs font-semibold text-[#C4C2D8]"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[#A78BFA] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F7C99]" />
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-10 pr-4 py-2.5 text-sm text-[#F8FAFC] placeholder-[#6B6885] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="smm-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign In"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#9C9AB8]">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-semibold text-[#A78BFA] hover:underline">
          Create Free Account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="relative min-h-screen flex flex-col bg-[#100D1C] text-[#F8FAFC] overflow-hidden">
      <div className="pointer-events-none absolute -top-32 left-1/4 h-[380px] w-[380px] rounded-full bg-[#8B5CF6]/20 blur-[120px] smm-aurora-1" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-[320px] w-[320px] rounded-full bg-[#A78BFA]/15 blur-[120px] smm-aurora-2" />
      <Navbar />
      <main className="relative flex-1 flex items-center justify-center px-4 py-12">
        <Suspense
          fallback={
            <div className="h-96 w-full max-w-md animate-pulse rounded-3xl bg-[#191629]" />
          }
        >
          <LoginFormInner />
        </Suspense>
      </main>
    </div>
  );
}
