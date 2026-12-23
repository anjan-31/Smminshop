"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Navbar } from "@/components/Navbar";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(
    token ? "Verifying your email address..." : "Missing verification token."
  );

  useEffect(() => {
    if (!token) return;
    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) {
          setStatus("success");
          setMessage(data.message || "Email verified successfully!");
        } else {
          setStatus("error");
          setMessage(data.error || "Verification failed.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Unable to verify email.");
      });
  }, [token]);

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 text-center shadow-xl">
      <div className="mb-4 flex justify-center">
        <BrandLogo size="md" />
      </div>
      {status === "loading" && (
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-indigo-600" />
      )}
      {status === "success" && (
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
      )}
      {status === "error" && (
        <AlertCircle className="mx-auto h-12 w-12 text-rose-600" />
      )}
      <h1 className="mt-4 text-xl font-extrabold text-slate-900">
        {status === "success"
          ? "Email Verified"
          : status === "loading"
          ? "Verifying..."
          : "Verification Issue"}
      </h1>
      <p className="mt-2 text-sm text-slate-600">{message}</p>
      <div className="mt-6">
        <Link
          href="/dashboard"
          className="inline-block rounded-xl gradient-primary px-6 py-2.5 text-sm font-bold text-white"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense
          fallback={
            <div className="h-60 w-full max-w-md animate-pulse rounded-3xl bg-slate-200" />
          }
        >
          <VerifyEmailInner />
        </Suspense>
      </main>
    </div>
  );
}
