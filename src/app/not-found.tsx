import Link from "next/link";
import { ArrowRight, Home, Search } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="inline-flex rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-extrabold text-indigo-700">
            404 — Page Not Found
          </div>
          <h1 className="mt-4 text-3xl font-extrabold text-slate-900">
            We couldn&apos;t find that page
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            The link may have moved or expired. Explore our live wholesale SMM
            services, INR pricing, or growth guides below.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-5 py-2.5 text-sm font-bold text-white"
            >
              <Home className="h-4 w-4" />
              Go Home
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-white"
            >
              <Search className="h-4 w-4 text-indigo-600" />
              Browse Services
            </Link>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1 text-sm font-bold text-indigo-600 hover:underline"
            >
              Read Blog
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
