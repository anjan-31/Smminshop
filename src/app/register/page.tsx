"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Lock,
  Gift,
  ArrowRight,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Navbar } from "@/components/Navbar";
import { useToast } from "@/components/ToastProvider";
import { trackEvent } from "@/lib/analytics";

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [step, setStep] = useState<"details" | "otp">("details");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState(
    searchParams.get("ref")?.toUpperCase() || ""
  );

  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [otpTargetText, setOtpTargetText] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const [googleEnabled, setGoogleEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleSendOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setErrorMsg("");

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          referralCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not send OTP");
        return;
      }

      setNormalizedPhone(data.phone);
      setMaskedPhone(data.maskedPhone || phone);
      setOtpTargetText(data.message || `Enter the 6-digit OTP sent to ${data.maskedPhone || phone}`);
      setDevOtpHint(data.devOtpPreview || "");
      setStep("otp");
      setCooldown(30);
      showToast(data.message || "OTP sent to your mobile number!", "success");
    } catch {
      setErrorMsg("Network error while sending OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalizedPhone || phone,
          otp: otp.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Invalid OTP");
        return;
      }

      showToast(data.message || "Account created!", "success");
      trackEvent("sign_up", { method: "mobile_otp" });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Network error while verifying OTP.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm rounded-3xl border border-[#A78BFA]/20 bg-[#191629]/92 p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:max-w-md sm:p-7">
      <div className="text-center">
        <div className="flex justify-center">
          <BrandLogo size="md" variant="dark-bg" showTagline />
        </div>
        <h1 className="mt-3 text-xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-2xl">
          {step === "details"
            ? "Create Free Account"
            : "Verify Mobile Number"}
        </h1>
        <p className="mt-1 text-xs text-[#9C9AB8] sm:text-sm">
          {step === "details"
            ? "Enter your details and mobile number to activate."
            : otpTargetText || `Enter the 6-digit OTP sent to ${maskedPhone}`}
        </p>
      </div>

      {errorMsg && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-medium text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {step === "details" ? (
        <>
          {googleEnabled && (
            <div className="mt-4">
              <a
                href={`/api/auth/google${
                  referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ""
                }`}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#100D1C] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition hover:border-[#A78BFA]/50 hover:bg-[#211D35] sm:py-2.5 sm:text-sm"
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
                Sign up with Google
              </a>
              <div className="relative my-3.5 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/[0.08]" />
                </div>
                <span className="relative bg-[#191629] px-2.5 text-[11px] font-medium text-[#8E8BA8]">
                  or register with mobile OTP
                </span>
              </div>
            </div>
          )}

          <form onSubmit={handleSendOtp} className="space-y-2.5 sm:space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#C4C2D8]">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F7C99]" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder-[#6B6885] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#C4C2D8]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F7C99]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder-[#6B6885] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#C4C2D8]">
                Mobile Number (OTP Verification)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F7C99]" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder-[#6B6885] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#C4C2D8]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F7C99]" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-8 pr-2.5 py-2 text-xs text-[#F8FAFC] placeholder-[#6B6885] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#C4C2D8]">
                  Confirm
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F7C99]" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-8 pr-2.5 py-2 text-xs text-[#F8FAFC] placeholder-[#6B6885] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 sm:text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#C4C2D8]">
                Referral Code{" "}
                <span className="font-normal text-[#7F7C99]">(Optional)</span>
              </label>
              <div className="relative">
                <Gift className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F7C99]" />
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="FRIEND123"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#100D1C] pl-9 pr-3 py-2 text-xs uppercase text-[#F8FAFC] placeholder-[#6B6885] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 sm:text-sm"
                />
              </div>
            </div>

            <p className="pt-0.5 text-[10px] text-[#8E8BA8]">
              By continuing, you agree to our{" "}
              <Link href="/terms" className="text-[#A78BFA] underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy-policy" className="text-[#A78BFA] underline">
                Privacy Policy
              </Link>
              .
            </p>

            <button
              type="submit"
              disabled={loading}
              className="smm-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-60 sm:py-3 sm:text-sm"
            >
              {loading ? "Sending OTP..." : "Send OTP to Phone"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-5 space-y-3.5">
          {devOtpHint && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <strong>Local Dev Mode (SMS Gateway Not Set):</strong> Your test
              OTP is <span className="font-mono font-extrabold">{devOtpHint}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#C4C2D8]">
              6-Digit Mobile OTP
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              className="w-full rounded-xl border border-white/[0.12] bg-[#100D1C] px-4 py-2.5 text-center font-mono text-xl font-extrabold tracking-[0.25em] text-[#F8FAFC] outline-none focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 sm:text-2xl"
            />
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="smm-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Verifying & Creating Account..." : "Verify OTP & Create Account"}
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setStep("details");
                setOtp("");
                setErrorMsg("");
              }}
              className="font-medium text-[#A1A1BC] hover:text-[#F8FAFC]"
            >
              Change Number
            </button>

            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={() => handleSendOtp()}
              className="inline-flex items-center gap-1 font-semibold text-[#A78BFA] disabled:text-[#6B6885]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
            </button>
          </div>
        </form>
      )}

      <p className="mt-4 text-center text-xs text-[#9C9AB8]">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-[#A78BFA] hover:underline">
          Sign In
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="relative min-h-screen flex flex-col bg-[#100D1C] text-[#F8FAFC] overflow-hidden">
      <div className="pointer-events-none absolute -top-32 left-1/4 h-[360px] w-[360px] rounded-full bg-[#8B5CF6]/20 blur-[120px] smm-aurora-1" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-[300px] w-[300px] rounded-full bg-[#A78BFA]/15 blur-[120px] smm-aurora-2" />
      <Navbar />
      <main className="relative flex-1 flex items-center justify-center px-3 py-6 sm:px-4 sm:py-10">
        <Suspense
          fallback={
            <div className="h-[420px] w-full max-w-sm animate-pulse rounded-3xl bg-[#191629] sm:max-w-md" />
          }
        >
          <RegisterFormInner />
        </Suspense>
      </main>
    </div>
  );
}
