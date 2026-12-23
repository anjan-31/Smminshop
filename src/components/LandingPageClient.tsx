"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  Wallet,
  Code2,
  Clock,
  Headphones,
  CheckCircle2,
  ChevronDown,
  Sparkles,
  QrCode,
  Smartphone,
  TrendingUp,
  Star,
  RefreshCw,
  Crown,
  Rocket,
  Tag,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { BrandLogo } from "./BrandLogo";
import { PlatformBadge, PlatformIcon } from "./PlatformBadge";
import { buildWhatsappHref, WhatsAppIcon } from "./WhatsAppIcon";
import { BLOG_POSTS } from "@/lib/blogData";
import { getSlugForPlatform } from "@/lib/platformsSeo";
import {
  formatInr,
  getServiceDisplayRate,
  isServiceRefillEnabled,
  SUPPORTED_PLATFORMS,
} from "@/lib/utils";

interface ServiceItem {
  _id: string;
  serviceId: number;
  name: string;
  description: string;
  platform: string;
  type?: string;
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
  estimatedDelivery: string;
  refillAvailable: boolean;
  refillDays?: number;
  status: string;
}

interface DemoTestimonial {
  name: string;
  role: string;
  quote: string;
}

const DEMO_TESTIMONIALS: DemoTestimonial[] = [
  {
    name: "Sample card 1",
    role: "Placeholder — not a customer",
    quote:
      "Example: add funds via UPI, choose a service from the live catalog, and paste a public link to place an order.",
  },
  {
    name: "Sample card 2",
    role: "Placeholder — not a customer",
    quote:
      "Example: check the INR rate per 1,000, refill badge, and min/max limits before confirming.",
  },
  {
    name: "Sample card 3",
    role: "Placeholder — not a customer",
    quote:
      "Example: track order status and start counts in Order History after payment is verified.",
  },
];

const DEFAULT_FAQS = [
  {
    q: "How does IndSmm Panel work without needing my social passwords?",
    a: "We never ask for your Instagram, YouTube, or social account passwords. You only paste the public profile, post, reel, or channel link, choose a service, and enter your desired quantity.",
  },
];

export function LandingPageClient({
  siteName,
  tagline,
  announcementBanner,
  initialServices,
  catalogCount,
  minRate = null,
  igBonusInr = 5,
  ytBonusInr = 5,
  faqs = DEFAULT_FAQS,
}: {
  siteName: string;
  tagline: string;
  announcementBanner: string;
  initialServices: ServiceItem[];
  catalogCount: number;
  minRate?: number | null;
  igBonusInr?: number;
  ytBonusInr?: number;
  faqs?: { q: string; a: string }[];
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const services = initialServices;
  const totalNewUserBonus = Math.max(0, igBonusInr) + Math.max(0, ytBonusInr);
  const newUserBonusLabel =
    totalNewUserBonus === 10
      ? "10rs free for new user"
      : `₹${totalNewUserBonus} free for new user`;

  const lowestDisplayRate =
    typeof minRate === "number" && minRate > 0
      ? minRate
      : services.length > 0
      ? Math.min(...services.map((s) => getServiceDisplayRate(s).price))
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {announcementBanner && (
        <div className="border-b border-sky-500/30 bg-[#020b24] px-4 py-2 text-center text-xs font-semibold text-amber-200 sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            {announcementBanner}
          </span>
        </div>
      )}

      <Navbar siteName={siteName} />

      <main className="flex-1">
        {/* HERO SECTION — IND SMM Royal Navy, Electric Blue & Gold Theme */}
        <section className="relative overflow-hidden brand-hero-bg pt-14 pb-20 text-white sm:pt-20 sm:pb-24">
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-8 sm:gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6 min-w-0">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-amber-400/50 bg-gradient-to-r from-amber-400/20 to-sky-500/20 px-3.5 py-1.5 text-xs font-extrabold text-amber-200 shadow-xs">
                  <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className="break-words">
                    Official {siteName} (indsmm.shop) • Main IG Provider Starting ₹1
                  </span>
                </div>

                <h1 className="mt-5 text-[clamp(1.85rem,6vw,2.5rem)] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
                  <span className="gradient-text-gold">SMM Panel India</span> — Main
                  IG Provider Starting ₹1
                </h1>

                <p className="mt-3 text-xs font-bold tracking-wide text-sky-300 sm:text-sm">
                  Genuine Profile Quality • Retail &amp; Reseller Panel • Instant UPI &amp; API v2
                </p>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-sky-100 sm:text-lg">
                  {tagline}. Automate Instagram, YouTube, Telegram, Facebook &amp;
                  11+ platforms directly with {siteName} (<strong>indsmm</strong>)
                  at wholesale INR rates—zero passwords needed.
                </p>

                <ul className="mt-4 max-w-xl space-y-2 text-sm text-sky-100">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      <strong className="text-white">Main IG Services Provider:</strong>{" "}
                      Genuine profile quality followers, Reels views &amp; likes with clear refill tags.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      <strong className="text-white">Starting ₹1 &amp; Instant UPI:</strong>{" "}
                      Pay via GPay, PhonePe, Paytm, QR, or automate bulk orders via Reseller API v2.
                    </span>
                  </li>
                </ul>

                {totalNewUserBonus > 0 && (
                  <Link
                    href="/register"
                    className="group mt-5 flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-400/20 via-amber-500/15 to-emerald-500/15 px-4 py-3 text-xs text-amber-50 shadow-lg shadow-amber-500/10 transition hover:border-amber-300 hover:bg-amber-400/25 sm:text-sm"
                  >
                    <div className="flex items-start gap-2.5">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <span>
                        <strong className="text-amber-300 capitalize">
                          {newUserBonusLabel} — Test Quality Free:
                        </strong>{" "}
                        Claim{" "}
                        {[
                          igBonusInr > 0 ? `₹${igBonusInr} IG Follow` : "",
                          ytBonusInr > 0 ? `₹${ytBonusInr} YT Subscribe` : "",
                        ]
                          .filter(Boolean)
                          .join(" + ")}{" "}
                        wallet bonus right after signup.
                      </span>
                    </div>
                    <span className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 transition group-hover:bg-amber-300">
                      Claim Free →
                    </span>
                  </Link>
                )}

                <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5">
                  <Link
                    href="/register"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl gradient-gold px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/25 transition hover:scale-[1.01] hover:brightness-105"
                  >
                    {totalNewUserBonus > 0
                      ? `Claim ${totalNewUserBonus === 10 ? "10rs" : `₹${totalNewUserBonus}`} Free & Start Now`
                      : "Start Free & Place Order"}
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-sky-400/50 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    Check ₹1+ Live Rate Card
                  </Link>
                </div>

                {/* 4 Official IND SMM Trust Pillars */}
                <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { icon: Rocket, label: "Starting ₹1 Tiers" },
                    { icon: ShieldCheck, label: "Webhook-Verified UPI" },
                    { icon: Headphones, label: "Genuine Profile Quality" },
                    { icon: Tag, label: "Retail & Reseller API" },
                  ].map((pill) => (
                    <div
                      key={pill.label}
                      className="flex items-center gap-2 rounded-xl border border-sky-400/35 bg-sky-950/60 px-3 py-2 text-xs font-bold text-sky-100"
                    >
                      <pill.icon className="h-4 w-4 shrink-0 text-amber-400" />
                      <span>{pill.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* LIVE CATALOG STATS (values come from the database, not sample data) */}
              <div className="lg:col-span-6 min-w-0">
                <div className="rounded-3xl border border-sky-400/30 bg-white p-4 text-slate-900 shadow-2xl shadow-sky-500/20 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <BrandLogo alt="IND SMM Emblem" size="sm" showText={false} />
                      <span className="text-sm font-extrabold text-slate-900">
                        Live Wholesale Catalog
                      </span>
                    </div>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      {catalogCount > 0
                        ? `${catalogCount} active services`
                        : "Catalog updating"}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5 sm:gap-3">
                    <div className="rounded-2xl gradient-primary p-3 sm:p-3.5 text-white">
                      <div className="text-[11px] font-medium text-white">
                        Active Services
                      </div>
                      <div className="mt-1 text-lg font-extrabold sm:text-xl">
                        {catalogCount > 0 ? catalogCount : "—"}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:p-3.5">
                      <div className="text-[11px] font-medium text-slate-500">
                        Lowest Rate / 1K
                      </div>
                      <div className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
                        {lowestDisplayRate !== null
                          ? formatInr(lowestDisplayRate)
                          : "—"}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:p-3.5">
                      <div className="text-[11px] font-medium text-slate-500">
                        Platforms
                      </div>
                      <div className="mt-1 text-lg font-extrabold text-emerald-700 sm:text-xl">
                        11+
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>How It Works</span>
                      <span className="text-indigo-600">Real-time rates</span>
                    </div>

                    <ol className="space-y-2 text-xs text-slate-700">
                      <li className="flex gap-2">
                        <span className="font-bold text-indigo-600">1.</span>
                        Create a free account and add funds via UPI/GPay/PhonePe/Paytm/QR.
                      </li>
                      <li className="flex gap-2">
                        <span className="font-bold text-indigo-600">2.</span>
                        Pick a service from the live catalog; the INR rate per 1,000 is shown before ordering.
                      </li>
                      <li className="flex gap-2">
                        <span className="font-bold text-indigo-600">3.</span>
                        Paste a public profile/post link and track status from Order History.
                      </li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PLATFORM STATISTICS */}
        <section className="border-y border-slate-200 bg-white py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {[
                {
                  label: "Supported Platforms",
                  value: "11+",
                  sub: "Instagram to Spotify",
                },
                {
                  label: "Catalog Services",
                  value: catalogCount > 0 ? String(catalogCount) : "Updating",
                  sub: catalogCount > 0 ? "Active in database" : "Custom catalog updating",
                },
                {
                  label: "Starting Rate",
                  value:
                    lowestDisplayRate !== null
                      ? formatInr(lowestDisplayRate)
                      : "INR Wallet",
                  sub:
                    lowestDisplayRate !== null
                      ? "Per 1,000 units"
                      : "Pay-as-you-go wholesale rates",
                },
                {
                  label: "API Rate Limiting",
                  value: "Per-Key",
                  sub: "Reseller API v2 quota management",
                },
              ].map((stat) => (
                <div key={stat.label} className="text-center md:text-left">
                  <div className="text-2xl font-extrabold gradient-text sm:text-3xl">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {stat.label}
                  </div>
                  <div className="text-xs text-slate-500">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SUPPORTED PLATFORMS */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Multi-Network Coverage
              </span>
              <h2 className="mt-2 text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold text-slate-900 sm:text-4xl">
                Instagram, YouTube, Telegram &amp; More SMM Services in India
              </h2>
              <p className="mt-3 text-slate-600">
                Click any network to filter live wholesale rates, min/max limits,
                and refill guarantees.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {SUPPORTED_PLATFORMS.map((platform) => (
                <Link
                  key={platform}
                  href={`/services/${getSlugForPlatform(platform)}`}
                  className="group flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/80 shadow-xs transition group-hover:scale-110 group-hover:bg-white group-hover:shadow-md">
                    <PlatformIcon platform={platform} className="w-7 h-7" />
                  </div>
                  <span className="mt-3 text-sm font-bold text-slate-800">
                    {platform}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* WHY CHOOSE US */}
        <section className="bg-white py-16 sm:py-20 border-y border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Why Creators & Agencies Switch
              </span>
              <h2 className="mt-2 text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold text-slate-900 sm:text-4xl">
                Why Indian Creators Choose This SMM Panel India
              </h2>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Wallet,
                  title: "Direct Wholesale INR Pricing",
                  desc: "Transparent Indian Rupee rates with no hidden USD FX markups. Pay strictly per unit from your wallet.",
                },
                {
                  icon: ShieldCheck,
                  title: "Webhook-Verified Razorpay UPI",
                  desc: "Every UPI, GPay, PhonePe, Paytm, and QR deposit is verified server-side via HMAC webhooks with duplicate protection.",
                },
                {
                  icon: RefreshCw,
                  title: "Automated Refill & Refund Engine",
                  desc: "Eligible orders support one-click refills, and cancelled or partial orders refund unspent wallet balance automatically.",
                },
                {
                  icon: Code2,
                  title: "Drop-In Reseller API v2",
                  desc: "Connect child panels or agency automations with rate-limited API keys, full service sync, and multi-order tracking.",
                },
                {
                  icon: Clock,
                  title: "Automated Provider Sync",
                  desc: "Orders forward seamlessly to configured upstream SMM providers with real-time start counts and remaining quantities.",
                },
                {
                  icon: Headphones,
                  title: "Dedicated Ticket & Email Alerts",
                  desc: "Track every order and support conversation from one clean inbox with low-balance alerts and status emails.",
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition hover:bg-white hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-primary text-white shadow-sm">
                    <feat.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feat.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* POPULAR SERVICES */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                  Best-Selling Services
                </span>
                <h2 className="mt-2 text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold text-slate-900">
                  Popular Growth Packages
                </h2>
              </div>
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-700"
              >
                Explore full catalog
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {services.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="text-base font-bold text-slate-900">
                  Service Catalog Is Being Updated
                </p>
                <p className="mt-1.5 text-sm text-slate-500">
                  Verified wholesale INR packages are added directly by our team. Check back soon or contact support for bulk agency requirements.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-5 py-2.5 text-xs font-bold text-white shadow-sm"
                  >
                    Request Custom Services
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-white"
                  >
                    View Catalog Page
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {services.map((svc) => {
                  const rate = getServiceDisplayRate(svc);
                  const hasRefill = isServiceRefillEnabled(svc);
                  return (
                    <div
                      key={svc._id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <PlatformBadge platform={svc.platform} />
                          <span className="text-xs font-semibold text-slate-500">
                            {hasRefill ? "Refill Ready" : "Verified Service"}
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 leading-snug">
                          {svc.name}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-500 line-clamp-2">
                          {svc.description || "Direct wholesale INR service."}
                        </p>
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <span className="text-2xl font-extrabold text-slate-900">
                              {formatInr(rate.price)}
                            </span>
                            <span className="text-xs text-slate-500">
                              {" "}
                              {rate.unitLabel}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-emerald-700">
                            {hasRefill ? "Refill Included" : svc.estimatedDelivery}
                          </span>
                        </div>
                        <Link
                          href={`/dashboard/new-order?serviceId=${svc._id}`}
                          className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-600"
                        >
                          Order Now
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="bg-white py-16 sm:py-20 border-y border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Simple 4-Step Flow
              </span>
              <h2 className="mt-2 text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold text-slate-900">
                Start Scaling in Under 2 Minutes
              </h2>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  title: "Create Free Account",
                  desc: "Register with email or one-click Google sign-in. Zero monthly fees.",
                },
                {
                  step: "02",
                  title: "Add Funds via UPI",
                  desc: "Top up with UPI, GPay, PhonePe, Paytm, or QR through Razorpay checkout.",
                },
                {
                  step: "03",
                  title: "Select Service & Link",
                  desc: "Choose your platform, paste your public URL, apply a coupon, and confirm.",
                },
                {
                  step: "04",
                  title: "Track & Refill Live",
                  desc: "Monitor progress, start count, and delivery in real time from your dashboard.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl gradient-primary text-sm font-extrabold text-white">
                    {item.step}
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRICING & PAYMENT METHODS */}
        <section id="pricing" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Pay-As-You-Go Wallet Pricing
              </span>
              <h2 className="mt-2 text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold text-slate-900">
                Affordable SMM Services in India — Pay-as-You-Go INR Pricing
              </h2>
              <p className="mt-3 text-slate-600">
                Every account gets wholesale pricing with zero subscription lock-in.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {[
                {
                  tier: "Creator Starter",
                  price: "₹0 / mo",
                  highlight: false,
                  desc: "Ideal for influencers & independent creators boosting posts and reels.",
                  perks: [
                    "Pay strictly per order from ₹10 minimum top-up",
                    ...(totalNewUserBonus > 0
                      ? [
                          `${
                            totalNewUserBonus === 10
                              ? "10rs free for new user"
                              : `₹${totalNewUserBonus} free for new user`
                          } via verified IG & YT rewards`,
                        ]
                      : []),
                    "Access all 11 social media platforms",
                    "Coupon discounts & refill protection",
                    "Email & dashboard order alerts",
                  ],
                  cta: "Start Free",
                  href: "/register",
                },
                {
                  tier: "Digital Agency Pro",
                  price: "Wholesale INR",
                  highlight: true,
                  desc: "Designed for marketing teams managing multiple brand accounts.",
                  perks: [
                    "Multi-order tracking & CSV-friendly order IDs",
                    "Dedicated priority support tickets",
                    "Instant UPI, GPay, PhonePe & Paytm billing",
                    "5% Referral commission on invited clients",
                  ],
                  cta: "Launch Agency Account",
                  href: "/register",
                },
                {
                  tier: "Reseller & Child Panel",
                  price: "API v2 Included",
                  highlight: false,
                  desc: "Automate order routing from your own storefront or scripts.",
                  perks: [
                    "Full /api/v2 JSON & form-encoded endpoints",
                    "Instant API key generation & usage logs",
                    "Single & batch multi-order status queries",
                    "Automated provider sync & refund ledger",
                  ],
                  cta: "Get API Key",
                  href: "/dashboard/api",
                },
              ].map((plan) => (
                <div
                  key={plan.tier}
                  className={`flex flex-col justify-between rounded-3xl p-5 sm:p-7 ${
                    plan.highlight
                      ? "gradient-primary text-white shadow-xl shadow-indigo-500/25"
                      : "border border-slate-200 bg-white text-slate-900 shadow-sm"
                  }`}
                >
                  <div>
                    <div
                      className={`text-xs font-bold uppercase tracking-wider ${
                        plan.highlight ? "text-white" : "text-indigo-600"
                      }`}
                    >
                      {plan.tier}
                    </div>
                    <div className="mt-2 text-3xl font-extrabold">{plan.price}</div>
                    <p
                      className={`mt-2 text-sm ${
                        plan.highlight ? "text-white" : "text-slate-600"
                      }`}
                    >
                      {plan.desc}
                    </p>

                    <ul className="mt-6 space-y-3 text-sm">
                      {plan.perks.map((p) => (
                        <li key={p} className="flex items-start gap-2.5">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 mt-0.5 ${
                              plan.highlight ? "text-emerald-300" : "text-emerald-600"
                            }`}
                          />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={plan.href}
                    className={`mt-8 block rounded-2xl px-5 py-3 text-center text-sm font-bold transition ${
                      plan.highlight
                        ? "bg-white text-indigo-700 hover:bg-indigo-50"
                        : "bg-slate-900 text-white hover:bg-indigo-600"
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              ))}
            </div>

            {/* PAYMENT METHODS BAR */}
            <div className="mt-12 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Seamless Indian Payment Methods
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Secured by Razorpay with server-side signature and webhook
                    verification.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {[
                    { name: "UPI", icon: Smartphone },
                    { name: "Google Pay", icon: Zap },
                    { name: "PhonePe", icon: Smartphone },
                    { name: "Paytm", icon: Wallet },
                    { name: "QR Code Pay", icon: QrCode },
                  ].map((pm) => (
                    <div
                      key={pm.name}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800"
                    >
                      <pm.icon className="h-4 w-4 text-indigo-600" />
                      {pm.name}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RESELLER API HIGHLIGHT */}
        <section id="api" className="bg-slate-900 py-16 text-white sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold text-indigo-300">
                  <Code2 className="h-3.5 w-3.5 shrink-0" />
                  Reseller API v2
                </span>
                <h2 className="mt-3 text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold sm:text-4xl">
                  Automate High-Volume Orders with One Clean Endpoint
                </h2>
                <p className="mt-4 text-slate-300 leading-relaxed">
                  Integrate directly with child panels, WordPress/WooCommerce plugins,
                  or custom Node/Python bots. Includes per-key rate limiting, usage
                  telemetry, and automated upstream provider forwarding.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/dashboard/api"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-400"
                  >
                    Open API Docs & Key Manager
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="min-w-0 rounded-2xl border border-slate-700 bg-slate-950 p-4 sm:p-5 font-mono text-xs text-slate-200 shadow-xl">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-slate-400">
                  <span className="font-bold text-slate-200">POST /api/v2</span>
                  <span className="break-all">application/x-www-form-urlencoded</span>
                </div>
                <pre className="overflow-x-auto leading-relaxed text-indigo-200">
{`curl -X POST https://indsmm.shop/api/v2 \\
  -d "key=YOUR_RESELLER_API_KEY" \\
  -d "action=add" \\
  -d "service=101" \\
  -d "link=https://instagram.com/yourhandle" \\
  -d "quantity=1000"

// JSON Response
{ "order": 100042 }`}
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* DEMO TESTIMONIALS
                Click-visible labels prevent any real customer association. */}
        <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Sample Reviews (Non-Customer Demo Content)
                </div>
                <h2 className="mt-2 text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold text-slate-900">
                  Sample Product/Workflow Demonstrations
                </h2>
              </div>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {DEMO_TESTIMONIALS.map((t) => (
                <div
                  key={t.name}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className="flex gap-1 text-amber-400"
                      aria-label="Rating shown for demonstration only: five out of five"
                    >
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="h-4 w-4 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                      Demo Review (Not a Customer)
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-700">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="mt-5 border-t border-slate-200/80 pt-3">
                    <div className="text-sm font-bold text-slate-900">{t.name}</div>
<div className="text-xs text-slate-500">{t.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Frequently Asked Questions
              </span>
              <h2 className="mt-2 text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold text-slate-900">
                Everything You Need to Know
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <button
                      type="button"
                      id={`faq-button-${idx}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${idx}`}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-4 sm:px-5 text-left text-sm font-bold text-slate-900 sm:text-base"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={`faq-panel-${idx}`}
                        role="region"
                        aria-labelledby={`faq-button-${idx}`}
                        className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600"
                      >
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-6 text-center">
              <Link
                href="/faq"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline"
              >
                View all SMM Panel FAQs
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* FEATURED GROWTH GUIDES & SERVICE HUBS (SEO COPY & INTERNAL LINKING) */}
        <section className="py-16 bg-white border-t border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-6 sm:p-10">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Main IG Services Provider · Retail &amp; Reseller
              </span>
               <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                 SMM Panel India by {siteName} — Main Instagram Provider &amp; Reseller
               </h2>
               <p className="mt-3 max-w-4xl text-sm leading-relaxed text-slate-600 sm:text-base">
                 <strong>SMM Panel India by {siteName}</strong> (also known as <strong className="text-indigo-600">ind smm</strong>, <strong className="text-indigo-600">indsmm</strong>, or <strong className="text-indigo-600">indsmm.shop</strong>) is a main{" "}
                 <strong>Instagram &amp; Social Media Services Provider</strong>{" "}
                 built for retail creators, D2C storefronts, digital marketing
                 agencies, and resellers seeking genuine profile quality services
                 starting from ₹1 on select packages in INR.
                {totalNewUserBonus > 0 ? (
                  <>
                    {" "}
                    New accounts can also claim{" "}
                    <strong>{newUserBonusLabel}</strong> through verified social
                    onboarding rewards,{" "}
                  </>
                ) : (
                  " "
                )}
                and every campaign runs using public profile or post links
                without ever requesting social passwords—backed by
                Razorpay-verified UPI, Google Pay, PhonePe, Paytm, and QR wallet
                funding.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    <Link href="/services/instagram" className="hover:text-indigo-600">
                      Instagram SMM Panel India
                    </Link>
                  </h3>
                  <h4 className="mt-1 text-xs font-semibold text-indigo-700">
                    Followers, Reels Views &amp; Likes
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600">
                    High-retention followers, fast Reels reach, and refill-tagged likes.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    <Link href="/services/youtube" className="hover:text-indigo-600">
                      YouTube SMM Panel India
                    </Link>
                  </h3>
                  <h4 className="mt-1 text-xs font-semibold text-indigo-700">
                    High-Retention Views &amp; Watch Hours
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600">
                    Paced YouTube views, Shorts visibility, and gradual subscriber tiers.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    <Link href="/services/telegram" className="hover:text-indigo-600">
                      Telegram SMM Panel India
                    </Link>
                  </h3>
                  <h4 className="mt-1 text-xs font-semibold text-indigo-700">
                    Channel Members &amp; Post Views
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600">
                    Channel &amp; group members, automated post views, and reactions.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    <Link href="/services/facebook" className="hover:text-indigo-600">
                      Facebook SMM Panel India
                    </Link>
                  </h3>
                  <h4 className="mt-1 text-xs font-semibold text-indigo-700">
                    Page Followers, Likes &amp; Reels
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600">
                    Scale brand pages, local business listings, and Facebook video reach.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    <Link href="/services/other" className="hover:text-indigo-600">
                      WhatsApp Channel SMM India
                    </Link>
                  </h3>
                  <h4 className="mt-1 text-xs font-semibold text-indigo-700">
                    Channel Members, Polls &amp; Reactions
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600">
                    Indian and global WhatsApp Channel followers, poll votes, and emojis.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    <Link href="/services/tiktok" className="hover:text-indigo-600">
                      TikTok SMM Panel Worldwide
                    </Link>
                  </h3>
                  <h4 className="mt-1 text-xs font-semibold text-indigo-700">
                    Video Views, Followers &amp; Shares
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600">
                    Global TikTok growth campaigns managed cleanly from one INR wallet.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:col-span-2">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    <Link href="/reseller-smm-panel" className="hover:text-indigo-600">
                      Reseller SMM Panel India &amp; Automated API v2
                    </Link>
                  </h3>
                  <h4 className="mt-1 text-xs font-semibold text-indigo-700">
                    Wholesale Markup Engine + Live Order Sync
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600">
                    Connect child panels and agency stores via POST /api/v2 with INR billing,
                    auto-refunds, and dashboard ticket support.
                  </p>
                </div>
              </div>
            </div>

            <div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                  SMM Knowledge Hub
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  Guides for Indian Creators, Brands &amp; Resellers
                </h2>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:underline"
              >
                Explore all guides
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {BLOG_POSTS.slice(0, 3).map((post) => (
                <article
                  key={post.slug}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                      {post.category} · {post.readTime}
                    </div>
                    <h3 className="mt-2 text-base font-extrabold text-slate-900 leading-snug">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="hover:text-indigo-600"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-3">
                      {post.description}
                    </p>
                  </div>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"
                  >
                    Read guide
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </article>
              ))}
            </div>
            </div>
          </div>
        </section>

        {/* CONTACT CTA */}
        <section className="pt-12 pb-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl rounded-3xl gradient-primary px-5 py-10 sm:px-12 sm:py-12 text-center text-white shadow-xl shadow-indigo-500/20">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Need Custom Agency Rates or Technical Help?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white sm:text-base">
              Our support desk assists Indian creators, resellers, and marketing
              teams through dashboard tickets, email, and WhatsApp.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl gradient-gold px-6 py-3 text-sm font-extrabold text-slate-950 shadow-md hover:brightness-105"
              >
                Create Free Account
              </Link>
              <Link
                href="/contact"
                className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl border border-sky-300/40 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20"
              >
                Contact Support
              </Link>
              <a
                href={buildWhatsappHref("+91 94046 74152")}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-3 text-sm font-bold text-white shadow-md ring-1 ring-white/25 hover:bg-[#14532d]"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                WhatsApp: +91 94046 74152
              </a>
              <a
                href="https://www.instagram.com/indsmm.shop/"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-pink-300/40 bg-[#9d174d] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#831843]"
              >
                Follow @indsmm.shop{igBonusInr > 0 ? ` (₹${igBonusInr} Bonus)` : ""}
              </a>
              <a
                href="https://www.youtube.com/@AnjanZV/"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-red-300/40 bg-red-700 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-red-800"
              >
                Subscribe @AnjanZV{ytBonusInr > 0 ? ` (₹${ytBonusInr} Bonus)` : ""}
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer siteName={siteName} />
    </div>
  );
}
