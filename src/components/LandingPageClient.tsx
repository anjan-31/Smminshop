"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Zap,
  ShieldCheck,
  Wallet,
  Code2,
  Clock,
  Headphones,
  CheckCircle2,
  ChevronDown,
  Sparkles,
  Search,
  RefreshCw,
  Layers,
  Terminal,
  Activity,
  Lock,
  Globe2,
  Gauge,
  BookOpen,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { useCurrency } from "./CurrencyProvider";
import { PlatformBadge, PlatformIcon } from "./PlatformBadge";
import { buildWhatsappHref, WhatsAppIcon } from "./WhatsAppIcon";
import { BLOG_POSTS } from "@/lib/blogData";
import { getSlugForPlatform } from "@/lib/platformsSeo";
import {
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

const DEFAULT_FAQS = [
  {
    q: "How does SMMin work without needing my social passwords?",
    a: "We never ask for your Instagram, YouTube, or social account passwords. You only paste the public profile, post, reel, or channel link, choose a service, and enter your desired quantity.",
  },
];

const PLATFORM_DESCRIPTIONS: Record<string, string> = {
  Instagram: "Followers, Reels views, likes & saves",
  YouTube: "Views, subscribers & watch hours",
  Facebook: "Page followers, likes & video views",
  Telegram: "Channel members & post views",
  TikTok: "Followers, views & engagement",
  "Twitter/X": "Followers, impressions & reposts",
  LinkedIn: "Connections, followers & post likes",
  Spotify: "Plays, followers & saves",
  Snapchat: "Spotlight views & followers",
  Pinterest: "Followers, saves & impressions",
  Other: "Multi-platform growth & combos",
};

const CORE_PLATFORM_ORDER = [
  "Instagram",
  "YouTube",
  "Facebook",
  "Telegram",
  "TikTok",
  "Twitter/X",
  "LinkedIn",
  "Spotify",
];

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
};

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
  const { formatPrice, currency } = useCurrency();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selectedPlatform, setSelectedPlatform] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [heroActiveIndex, setHeroActiveIndex] = useState<number>(0);

  const services = initialServices;
  const totalNewUserBonus = Math.max(0, igBonusInr) + Math.max(0, ytBonusInr);
  const newUserBonusLabel =
    totalNewUserBonus === 10
      ? "₹10 Free Bonus for New Users"
      : `₹${totalNewUserBonus} Free Bonus for New Users`;

  const lowestDisplayRate =
    typeof minRate === "number" && minRate > 0
      ? minRate
      : services.length > 0
      ? Math.min(...services.map((s) => getServiceDisplayRate(s).price))
      : null;

  const availablePlatforms = useMemo(() => {
    const set = new Set(services.map((s) => s.platform));
    return ["All", ...Array.from(set)];
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((svc) => {
      const matchPlatform =
        selectedPlatform === "All" || svc.platform === selectedPlatform;
      if (!matchPlatform) return false;
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.platform.toLowerCase().includes(q) ||
        String(svc.serviceId).includes(q) ||
        (svc.description || "").toLowerCase().includes(q)
      );
    });
  }, [services, selectedPlatform, searchQuery]);

  const orderedPlatforms = useMemo(() => {
    const merged = new Set<string>([
      ...CORE_PLATFORM_ORDER,
      ...SUPPORTED_PLATFORMS,
    ]);
    return Array.from(merged);
  }, []);

  const heroService =
    services.length > 0 ? services[heroActiveIndex % services.length] : null;

  const brandLabel = siteName === "IND SMM" ? "SMMin" : siteName;

  const getPlatformHref = (platform: string) => {
    const slug = getSlugForPlatform(platform);
    if (slug) return `/${slug}`;
    return `/services?platform=${encodeURIComponent(platform)}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#100D1C] text-[#F8FAFC] overflow-x-hidden">
      {/* Slim Animated Announcement Ribbon */}
      {announcementBanner && (
        <div className="relative overflow-hidden border-b border-[#A78BFA]/15 bg-[#191629]/90 px-4 py-2 text-center text-xs font-medium text-[#E2E0F5]">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#8B5CF6]/10 via-transparent to-[#10B981]/10" />
          <Link
            href="/register"
            className="relative inline-flex flex-wrap items-center justify-center gap-2 transition hover:text-[#A78BFA]"
          >
            <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
            <span className="max-w-[90vw] truncate sm:max-w-none sm:whitespace-normal">
              {announcementBanner}
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 text-[#A78BFA]" />
          </Link>
        </div>
      )}

      <Navbar siteName={brandLabel} />

      <main className="flex-1">
        {/* ============================================================
            SECTION 1: FUTURISTIC HERO WITH ANIMATED AURORA + LIVE PREVIEW
            ============================================================ */}
        <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
          {/* Animated gradient aurora blobs */}
          <div className="pointer-events-none absolute inset-0 brand-hero-bg" />
          <div className="pointer-events-none absolute inset-0 smm-grid-bg opacity-80" />
          <div className="pointer-events-none absolute -top-32 left-[8%] h-[420px] w-[420px] rounded-full bg-[#8B5CF6]/25 blur-[120px] smm-aurora-1" />
          <div className="pointer-events-none absolute top-12 right-[4%] h-[380px] w-[380px] rounded-full bg-[#A78BFA]/18 blur-[120px] smm-aurora-2" />
          <div className="pointer-events-none absolute bottom-0 left-1/2 h-[220px] w-[520px] -translate-x-1/2 rounded-full bg-[#10B981]/10 blur-[110px]" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
              {/* Left: Editorial SaaS Headline */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-7 min-w-0"
              >
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#8B5CF6]/45 bg-gradient-to-r from-[#8B5CF6]/20 via-[#191629]/90 to-[#10B981]/15 px-3 py-1.5 text-[11px] font-semibold text-[#F8FAFC] shadow-[0_0_24px_-6px_rgba(139,92,246,0.55)] backdrop-blur-md sm:gap-2.5 sm:px-4 sm:text-xs">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#10B981] shadow-[0_0_10px_#10B981] animate-pulse" />
                  <span className="truncate">
                    🇮🇳 India&apos;s Affordable SMM Panel
                  </span>
                  <span className="hidden text-[#A78BFA]/60 sm:inline">|</span>
                  <span className="inline-flex shrink-0 items-center rounded-full border border-[#10B981]/40 bg-[#10B981]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#34D399] sm:text-[11px]">
                    Starting {currency === "INR" ? "₹0.12" : formatPrice(0.12)}
                  </span>
                </div>

                <h1 className="fluid-hero-title mt-5 font-extrabold tracking-tight text-[#F8FAFC] sm:mt-6">
                  Affordable{" "}
                  <span className="bg-gradient-to-r from-[#C4B5FD] via-[#8B5CF6] to-[#34D399] bg-clip-text text-transparent drop-shadow-[0_0_28px_rgba(139,92,246,0.35)]">
                    SMM Panel in India
                  </span>{" "}
                  for{" "}
                  <span className="bg-gradient-to-r from-[#F8FAFC] via-[#DDD6FE] to-[#A78BFA] bg-clip-text text-transparent">
                    Social Media Growth
                  </span>
                </h1>

                <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#E8E6F7] sm:text-lg">
                  Grow your social media presence with{" "}
                  <span className="font-bold text-[#C4B5FD]">SMMin</span>, an
                  affordable SMM panel in India offering{" "}
                  <span className="font-semibold text-[#F8FAFC]">
                    Instagram followers, likes, views
                  </span>
                  ,{" "}
                  <span className="font-semibold text-[#F8FAFC]">
                    YouTube subscribers
                  </span>
                  ,{" "}
                  <span className="font-semibold text-[#F8FAFC]">
                    Telegram members
                  </span>{" "}
                  and more.
                </p>

                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#B5B3CE] sm:text-[15px]">
                  Discover budget-friendly social media marketing services with{" "}
                  <span className="font-medium text-[#DDD6FE]">
                    transparent pricing
                  </span>
                  , easy ordering,{" "}
                  <span className="font-medium text-[#34D399]">
                    instant UPI payments
                  </span>{" "}
                  and a simple user-friendly dashboard. Choose from a wide range
                  of services for your social media growth.
                </p>

                {/* Primary CTAs */}
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/register"
                    className="smm-btn-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#live-catalog"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-[#191629]/75 px-7 py-3.5 text-sm font-semibold text-[#F8FAFC] backdrop-blur-md transition hover:border-[#A78BFA]/50 hover:bg-[#211D35]"
                  >
                    <Layers className="h-4 w-4 text-[#A78BFA]" />
                    Explore Services
                  </a>
                </div>

                {/* Bonus Highlight Pill */}
                {totalNewUserBonus > 0 && (
                  <Link
                    href="/register"
                    className="group mt-6 inline-flex max-w-xl items-center gap-3 rounded-2xl border border-[#10B981]/25 bg-[#10B981]/[0.08] px-4 py-2.5 text-xs text-[#D1FAE5] transition hover:border-[#10B981]/50 hover:bg-[#10B981]/[0.13] sm:text-sm"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-[#10B981]" />
                    <span>
                      <strong className="font-semibold text-[#34D399]">
                        {newUserBonusLabel}:
                      </strong>{" "}
                      {[
                        igBonusInr > 0 ? `₹${igBonusInr} IG Follow` : "",
                        ytBonusInr > 0 ? `₹${ytBonusInr} YT Subscribe` : "",
                      ]
                        .filter(Boolean)
                        .join(" + ")}{" "}
                      credited right inside your dashboard.
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#34D399] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                )}

                {/* Minimal Trust Line */}
                <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-[#A8A6C2]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    Affordable Prices
                  </span>
                  <span className="text-[#4A4668]" aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    Easy Ordering
                  </span>
                  <span className="text-[#4A4668]" aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    Instant UPI Payments
                  </span>
                  <span className="text-[#4A4668]" aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    24/7 Order Access
                  </span>
                </div>
              </motion.div>

              {/* Right: Interactive Live Catalog Command Card */}
              <motion.div
                initial={{ opacity: 0, y: 26, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.65,
                  delay: 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="lg:col-span-5 min-w-0"
              >
                <div className="relative">
                  <div className="pointer-events-none absolute -inset-1 rounded-[28px] bg-gradient-to-br from-[#8B5CF6]/40 via-transparent to-[#10B981]/25 blur-xl" />
                  <div className="relative rounded-3xl smm-glass p-5 sm:p-6 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.8)]">
                    {/* Top Window Bar */}
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />
                        <span className="text-xs font-semibold tracking-wide text-[#F8FAFC]">
                          Live Order Console
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#34D399]">
                        <Activity className="h-3 w-3" />
                        Real-time INR
                      </span>
                    </div>

                    {heroService ? (
                      <>
                        {/* Quick Service Switcher */}
                        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                          {services.slice(0, 5).map((svc, idx) => (
                            <button
                              key={svc._id}
                              type="button"
                              onClick={() => setHeroActiveIndex(idx)}
                              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                                idx === heroActiveIndex % services.length
                                  ? "border-[#8B5CF6] bg-[#8B5CF6]/20 text-[#F8FAFC]"
                                  : "border-white/[0.08] bg-[#100D1C]/60 text-[#A1A1BC] hover:border-[#A78BFA]/40 hover:text-[#F8FAFC]"
                              }`}
                            >
                              <PlatformIcon
                                platform={svc.platform}
                                className="h-3.5 w-3.5"
                              />
                              #{svc.serviceId}
                            </button>
                          ))}
                        </div>

                        {/* Active Service Preview */}
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={heroService._id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.22 }}
                            className="mt-4 rounded-2xl border border-white/[0.08] bg-[#100D1C]/80 p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <PlatformBadge
                                platform={heroService.platform}
                                variant="dark"
                              />
                              <span className="font-mono text-xs text-[#A78BFA]">
                                ID #{heroService.serviceId}
                              </span>
                            </div>

                            <h3 className="mt-3 text-sm font-semibold leading-snug text-[#F8FAFC] line-clamp-2">
                              {heroService.name}
                            </h3>

                            <div className="mt-4 grid grid-cols-2 gap-3">
                              <div className="rounded-xl border border-white/[0.06] bg-[#191629] p-3">
                                <p className="text-[10px] uppercase tracking-wider text-[#8E8BA8]">
                                  Rate {getServiceDisplayRate(heroService).unitLabel}
                                </p>
                                <p className="mt-1 font-mono text-lg font-bold text-[#F8FAFC]">
                                  {formatPrice(getServiceDisplayRate(heroService).price)}
                                </p>
                              </div>
                              <div className="rounded-xl border border-white/[0.06] bg-[#191629] p-3">
                                <p className="text-[10px] uppercase tracking-wider text-[#8E8BA8]">
                                  Min / Max
                                </p>
                                <p className="mt-1 font-mono text-sm font-semibold text-[#DDD6FE]">
                                  {heroService.minQuantity.toLocaleString("en-IN")} –{" "}
                                  {heroService.maxQuantity.toLocaleString("en-IN")}
                                </p>
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A1A1BC]">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-[#A78BFA]" />
                                {heroService.estimatedDelivery || "Fast Start"}
                              </span>
                              {isServiceRefillEnabled(heroService) && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2 py-0.5 font-medium text-[#34D399]">
                                  <RefreshCw className="h-3 w-3" />
                                  Refill Protected
                                </span>
                              )}
                            </div>

                            <Link
                              href={`/dashboard/new-order?service=${heroService.serviceId}`}
                              className="smm-btn-primary mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold"
                            >
                              Order Service #{heroService.serviceId}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </motion.div>
                        </AnimatePresence>
                      </>
                    ) : (
                      <div className="mt-5 rounded-2xl border border-white/[0.08] bg-[#100D1C]/80 p-6 text-center">
                        <p className="text-sm font-medium text-[#F8FAFC]">
                          Full live INR catalog ready inside dashboard
                        </p>
                        <Link
                          href="/services"
                          className="smm-btn-primary mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
                        >
                          Browse Services
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}

                    {/* Mini Footer Telemetry */}
                    <div className="mt-4 flex items-center justify-between text-[11px] text-[#8E8BA8]">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="h-3 w-3 text-[#10B981]" />
                        Encrypted Razorpay UPI
                      </span>
                      <Link
                        href="/services"
                        className="font-medium text-[#A78BFA] hover:text-[#F8FAFC]"
                      >
                        View all {catalogCount > 0 ? catalogCount : ""} services →
                      </Link>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* ============================================================
                SECTION 2: FLOATING BENTO STATISTICS BAR
                ============================================================ */}
            <motion.div
              {...fadeUp}
              className="mt-16 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-20 lg:grid-cols-4"
            >
              {[
                {
                  label: "Live Active Services",
                  value:
                    catalogCount > 0
                      ? catalogCount.toLocaleString("en-IN")
                      : services.length > 0
                      ? `${services.length}+`
                      : "Live",
                  sub: "Synced from real catalog",
                  icon: Layers,
                  accent: "text-[#A78BFA]",
                },
                {
                  label: "Starting Rate",
                  value:
                    lowestDisplayRate !== null
                      ? formatPrice(lowestDisplayRate)
                      : `${formatPrice(1)}+`,
                  sub: "Direct INR billing",
                  icon: Gauge,
                  accent: "text-[#10B981]",
                },
                {
                  label: "Payment Rails",
                  value: "Instant UPI",
                  sub: "GPay · PhonePe · Paytm",
                  icon: Wallet,
                  accent: "text-[#A78BFA]",
                },
                {
                  label: "Developer Engine",
                  value: "REST API v2",
                  sub: "Automated order & refill",
                  icon: Terminal,
                  accent: "text-[#10B981]",
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl smm-surface smm-card-hover p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#9C9AB8]">
                        {stat.label}
                      </span>
                      <Icon className={`h-4 w-4 ${stat.accent}`} />
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-[#7F7C99]">{stat.sub}</p>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {/* ============================================================
            SECTION 3: PLATFORM SELECTION HUB
            ============================================================ */}
        <section
          id="platforms"
          className="relative border-t border-white/[0.06] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              {...fadeUp}
              className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
                  Multi-Platform Coverage
                </p>
                <h2 className="fluid-section-title mt-2 font-bold text-[#F8FAFC]">
                  Choose your growth channel.
                </h2>
                <p className="mt-2 max-w-xl text-sm text-[#9C9AB8] sm:text-base">
                  Dedicated INR service hubs engineered for creators, agencies,
                  and high-volume resellers across every major network.
                </p>
              </div>
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A78BFA]/25 bg-[#191629] px-4 py-2 text-xs font-semibold text-[#DDD6FE] transition hover:border-[#8B5CF6] hover:text-[#F8FAFC]"
              >
                Full Rate Card
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>

            <div className="mt-8 grid grid-cols-3 gap-2.5 sm:mt-10 sm:gap-3.5 md:grid-cols-4">
              {orderedPlatforms.map((platform, idx) => (
                <motion.div
                  key={platform}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.24) }}
                >
                  <Link
                    href={getPlatformHref(platform)}
                    className="group flex h-full flex-col items-center justify-center rounded-2xl smm-surface smm-card-hover p-3 text-center sm:items-stretch sm:justify-between sm:p-5 sm:text-left"
                  >
                    <div className="flex items-start justify-center sm:justify-between sm:gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#100D1C] transition group-hover:border-[#8B5CF6]/50 sm:h-11 sm:w-11">
                        <PlatformIcon platform={platform} className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <ArrowUpRight className="hidden h-4 w-4 text-[#7F7C99] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#A78BFA] sm:block" />
                    </div>
                    <div className="mt-2.5 sm:mt-5">
                      <h3 className="text-[11px] font-semibold leading-tight text-[#F8FAFC] sm:text-base">
                        {platform}
                      </h3>
                      <p className="mt-1 hidden text-xs leading-relaxed text-[#9C9AB8] sm:block">
                        {PLATFORM_DESCRIPTIONS[platform] ||
                          "Verified growth & engagement packages"}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 4: INTERACTIVE LIVE CATALOG PREVIEW
            ============================================================ */}
        <section
          id="live-catalog"
          className="relative border-t border-white/[0.06] bg-[#141024]/60 py-20 sm:py-24"
        >
          <div className="pointer-events-none absolute right-0 top-1/3 h-[340px] w-[340px] rounded-full bg-[#8B5CF6]/12 blur-[120px]" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              {...fadeUp}
              className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#10B981]">
                  Live Catalog Preview
                </p>
                <h2 className="fluid-section-title mt-2 font-bold text-[#F8FAFC]">
                  Transparent INR rates, zero surprises.
                </h2>
                <p className="mt-2 max-w-xl text-sm text-[#9C9AB8] sm:text-base">
                  Filter live database services by platform or search by name
                  and service ID before ordering.
                </p>
              </div>

              {/* Search Input */}
              <div className="relative w-full lg:w-80">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8BA8]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search service or #ID..."
                  aria-label="Search live services"
                  className="w-full rounded-full border border-white/[0.1] bg-[#191629] py-2.5 pl-10 pr-4 text-sm text-[#F8FAFC] placeholder-[#7F7C99] transition focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/25"
                />
              </div>
            </motion.div>

            {/* Filter Pills — Single Clean Line */}
            <div className="mt-6 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:mt-7 sm:gap-2">
              {availablePlatforms.map((plat) => (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setSelectedPlatform(plat)}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs ${
                    selectedPlatform === plat
                      ? "border-[#8B5CF6] bg-[#8B5CF6]/20 text-[#F8FAFC] shadow-[0_0_16px_-6px_rgba(139,92,246,0.7)]"
                      : "border-white/[0.08] bg-[#191629] text-[#A1A1BC] hover:border-[#A78BFA]/40 hover:text-[#F8FAFC]"
                  }`}
                >
                  {plat !== "All" && (
                    <PlatformIcon platform={plat} className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  )}
                  {plat}
                </button>
              ))}
            </div>

            {/* Interactive Service Cards Grid */}
            {filteredServices.length > 0 ? (
              <div className="mt-6 grid grid-cols-3 gap-2 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                {filteredServices.map((svc) => {
                  const rate = getServiceDisplayRate(svc);
                  const refillOn = isServiceRefillEnabled(svc);
                  return (
                    <motion.div
                      layout
                      key={svc._id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="group flex flex-col justify-between rounded-xl smm-surface smm-card-hover p-2.5 sm:rounded-2xl sm:p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 sm:gap-2">
                          <span className="inline-flex sm:hidden">
                            <PlatformIcon platform={svc.platform} className="h-4 w-4" />
                          </span>
                          <span className="hidden sm:inline-flex">
                            <PlatformBadge platform={svc.platform} variant="dark" />
                          </span>
                          <span className="rounded bg-[#100D1C] px-1 py-0.5 font-mono text-[9px] font-semibold text-[#A78BFA] sm:rounded-md sm:border sm:border-white/[0.08] sm:px-2 sm:text-[11px]">
                            #{svc.serviceId}
                          </span>
                        </div>

                        <h3 className="mt-2 text-[11px] font-semibold leading-tight text-[#F8FAFC] line-clamp-2 group-hover:text-[#DDD6FE] sm:mt-4 sm:text-[15px] sm:leading-snug">
                          {svc.name}
                        </h3>

                        {svc.description && (
                          <p className="mt-2 hidden text-xs leading-relaxed text-[#9C9AB8] line-clamp-2 sm:block">
                            {svc.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-2.5 border-t border-white/[0.06] pt-2 sm:mt-5 sm:pt-4">
                        <div className="flex items-end justify-between gap-1 sm:gap-3">
                          <div className="min-w-0">
                            <p className="hidden text-[10px] font-medium uppercase tracking-wider text-[#8E8BA8] sm:block">
                              Rate {rate.unitLabel}
                            </p>
                            <p className="font-mono text-xs font-bold text-[#F8FAFC] sm:mt-0.5 sm:text-xl">
                              {formatPrice(rate.price)}
                            </p>
                          </div>

                          <div className="hidden flex-col items-end gap-1 sm:flex">
                            {refillOn && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-semibold text-[#34D399]">
                                <RefreshCw className="h-2.5 w-2.5" />
                                Refill
                              </span>
                            )}
                            <span className="text-[11px] text-[#8E8BA8]">
                              {svc.minQuantity.toLocaleString("en-IN")} –{" "}
                              {svc.maxQuantity.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>

                        <Link
                          href={`/dashboard/new-order?service=${svc.serviceId}`}
                          className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-[#A78BFA]/25 bg-[#8B5CF6]/15 py-1.5 text-[10px] font-semibold text-[#DDD6FE] transition hover:border-[#8B5CF6] hover:bg-[#8B5CF6] hover:text-[#F8FAFC] sm:mt-4 sm:gap-1.5 sm:rounded-xl sm:py-2.5 sm:text-xs"
                        >
                          Order
                          <span className="hidden sm:inline"> Now</span>
                          <ArrowRight className="hidden h-3.5 w-3.5 sm:inline" />
                        </Link>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-white/[0.08] bg-[#191629]/70 p-10 text-center">
                <p className="text-sm text-[#A8A6C2]">
                  No services matched your filter. Explore the complete live
                  rate card to view all available tiers.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  {(searchQuery || selectedPlatform !== "All") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedPlatform("All");
                      }}
                      className="rounded-full border border-white/[0.12] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-white/[0.06]"
                    >
                      Reset Filters
                    </button>
                  )}
                  <Link
                    href="/services"
                    className="smm-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
                  >
                    Open Full Catalog
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            <div className="mt-10 text-center">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-full border border-[#A78BFA]/30 bg-[#191629] px-6 py-3 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#8B5CF6] hover:bg-[#211D35]"
              >
                Explore All{" "}
                {catalogCount > 0 ? catalogCount.toLocaleString("en-IN") : ""}{" "}
                Live Services
                <ArrowRight className="h-4 w-4 text-[#A78BFA]" />
              </Link>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 5: BENTO FEATURE GRID (FINTECH SaaS INFRASTRUCTURE)
            ============================================================ */}
        <section className="relative border-t border-white/[0.06] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeUp} className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
                Infrastructure
              </p>
              <h2 className="fluid-section-title mt-2 font-bold text-[#F8FAFC]">
                Engineered like modern fintech.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#9C9AB8] sm:text-base">
                No cluttered legacy panels or guesswork. Every deposit, order,
                and refill runs through verified server-side automation.
              </p>
            </motion.div>

            <div className="mt-8 grid grid-cols-2 gap-2.5 sm:mt-12 sm:gap-4 lg:grid-cols-3">
              {[
                {
                  icon: Wallet,
                  title: "Instant Razorpay UPI Wallet",
                  desc: "Top up via GPay, PhonePe, Paytm, or QR. Wallet balance credits automatically after webhook verification.",
                  badge: "Live INR",
                  badgeColor: "text-[#34D399] bg-[#10B981]/15",
                },
                {
                  icon: ShieldCheck,
                  title: "Zero-Password Architecture",
                  desc: "Place orders strictly with public URLs — your social account credentials are never requested or stored.",
                  badge: "Safe",
                  badgeColor: "text-[#C4B5FD] bg-[#8B5CF6]/15",
                },
                {
                  icon: RefreshCw,
                  title: "One-Click Refill Warranty",
                  desc: "Eligible services display clear refill badges and trigger automated refill checks directly from Order History.",
                  badge: "Protected",
                  badgeColor: "text-[#34D399] bg-[#10B981]/15",
                },
                {
                  icon: Zap,
                  title: "Wholesale Direct Pricing",
                  desc: "Transparent per-1,000 INR rates with zero USD forex markups — built for both retail buyers and agencies.",
                  badge: "Transparent",
                  badgeColor: "text-[#C4B5FD] bg-[#8B5CF6]/15",
                },
                {
                  icon: Globe2,
                  title: "Live Order Telemetry",
                  desc: "Track start count, delivered quantity, remaining balance, and automatic refunds on partial cancellations.",
                  badge: "Real-Time",
                  badgeColor: "text-[#34D399] bg-[#10B981]/15",
                },
                {
                  icon: Headphones,
                  title: "Human WhatsApp & Ticket Support",
                  desc: "Reach real support for order guidance, reseller onboarding, or custom high-volume campaigns.",
                  badge: "Responsive",
                  badgeColor: "text-[#C4B5FD] bg-[#8B5CF6]/15",
                },
              ].map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <motion.div
                    key={feat.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                    className="rounded-2xl smm-surface smm-card-hover p-3.5 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#A78BFA]/25 bg-[#8B5CF6]/12 text-[#A78BFA] sm:h-11 sm:w-11">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide sm:px-2.5 sm:text-[10px] ${feat.badgeColor}`}
                      >
                        {feat.badge}
                      </span>
                    </div>
                    <h3 className="mt-3 text-xs font-semibold leading-snug text-[#F8FAFC] sm:mt-5 sm:text-base">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#9C9AB8] line-clamp-3 sm:mt-2 sm:line-clamp-none sm:text-sm">
                      {feat.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 6: 4-STEP HORIZONTAL LAUNCH WORKFLOW
            ============================================================ */}
        <section className="relative border-t border-white/[0.06] bg-[#141024]/50 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeUp} className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
                How It Works
              </p>
              <h2 className="fluid-section-title mt-2 font-bold text-[#F8FAFC]">
                From signup to live delivery in minutes.
              </h2>
            </motion.div>

            <div className="mt-8 grid grid-cols-2 gap-2.5 sm:mt-12 sm:gap-4 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  title: "Create Free Account",
                  desc: "Sign up with email OTP or Google login — no subscription fees.",
                },
                {
                  step: "02",
                  title: "Fund INR Wallet",
                  desc: "Add balance instantly via UPI, GPay, PhonePe, Paytm, or QR code.",
                },
                {
                  step: "03",
                  title: "Select Service & Link",
                  desc: "Choose any live service ID, paste your public URL, and submit.",
                },
                {
                  step: "04",
                  title: "Track & Refill Live",
                  desc: "Monitor progress, start count, and trigger refills from dashboard.",
                },
              ].map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  className="relative rounded-2xl smm-surface p-3.5 sm:p-6"
                >
                  <span className="font-mono text-lg font-bold text-[#8B5CF6]/80 sm:text-2xl">
                    {item.step}
                  </span>
                  <h3 className="mt-2.5 text-xs font-semibold leading-snug text-[#F8FAFC] sm:mt-4 sm:text-base">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#9C9AB8] sm:mt-2 sm:text-sm">
                    {item.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 7: RESELLER API v2 SPOTLIGHT
            ============================================================ */}
        <section className="relative border-t border-white/[0.06] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-7 overflow-hidden rounded-3xl border border-[#A78BFA]/20 bg-gradient-to-br from-[#191629] via-[#17122B] to-[#100D1C] p-5 sm:p-10 lg:grid-cols-12 lg:gap-10 lg:p-12">
              <motion.div {...fadeUp} className="min-w-0 lg:col-span-6">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A78BFA]/25 bg-[#8B5CF6]/15 px-3 py-1 text-xs font-semibold text-[#C4B5FD]">
                  <Code2 className="h-3.5 w-3.5" />
                  Reseller API v2
                </span>
                <h2 className="fluid-section-title mt-4 font-bold text-[#F8FAFC] break-words">
                  Built for agencies &amp; high-volume resellers.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#A8A6C2] break-words sm:text-base">
                  Connect your own storefront or automation workflow directly to{" "}
                  <code className="rounded bg-[#100D1C] px-1.5 py-0.5 font-mono text-xs text-[#A78BFA] whitespace-nowrap">
                    POST /api/v2
                  </code>
                  . Sync services, check wallet balance, create orders, and pull
                  multi-order status in real time.
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:gap-3">
                  <Link
                    href="/reseller-smm-panel"
                    className="smm-btn-primary inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                  >
                    Explore Reseller Panel
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dashboard/api"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-[#100D1C]/60 px-6 py-3 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#A78BFA]/50"
                  >
                    View API Docs
                  </Link>
                </div>
              </motion.div>

              <motion.div {...fadeUp} className="min-w-0 lg:col-span-6">
                <div className="w-full max-w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0914] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]/80" />
                    </div>
                    <span className="font-mono text-[11px] text-[#8E8BA8]">
                      POST /api/v2
                    </span>
                  </div>
                  <pre className="w-full max-w-full overflow-x-auto no-scrollbar p-3.5 font-mono text-[11px] leading-relaxed text-[#DDD6FE] sm:p-5 sm:text-xs">
                    <code>{`{
  "key": "YOUR_API_KEY",
  "action": "add",
  "service": ${heroService ? heroService.serviceId : 101},
  "link": "https://instagram.com/yourhandle",
  "quantity": 1000
}

// 200 OK
{
  "order": 948271,
  "status": "In Progress",
  "currency": "INR"
}`}</code>
                  </pre>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 8: GROWTH GUIDES (BLOG)
            ============================================================ */}
        {BLOG_POSTS.length > 0 && (
          <section className="relative border-t border-white/[0.06] py-20 sm:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <motion.div
                {...fadeUp}
                className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
                    Resources
                  </p>
                  <h2 className="fluid-section-title mt-2 font-bold text-[#F8FAFC]">
                    Growth playbooks &amp; guides.
                  </h2>
                </div>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A78BFA] hover:text-[#F8FAFC]"
                >
                  All Articles
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </motion.div>

              <div className="mt-8 grid grid-cols-2 gap-2.5 sm:mt-10 sm:gap-4 md:grid-cols-3">
                {BLOG_POSTS.slice(0, 3).map((post) => (
                  <Link
                    key={post.slug}
                    href={`/blog/${post.slug}`}
                    className="group flex flex-col justify-between rounded-2xl smm-surface smm-card-hover p-3.5 sm:p-6"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#A78BFA] sm:gap-1.5 sm:text-[11px]">
                        <BookOpen className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                        {post.readTime || "Guide"}
                      </span>
                      <h3 className="mt-2 text-xs font-semibold leading-snug text-[#F8FAFC] line-clamp-3 group-hover:text-[#DDD6FE] sm:mt-3 sm:text-base sm:line-clamp-none">
                        {post.title}
                      </h3>
                      <p className="mt-1.5 hidden text-xs leading-relaxed text-[#9C9AB8] line-clamp-3 sm:mt-2 sm:block">
                        {post.description}
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#A78BFA] group-hover:text-[#F8FAFC] sm:mt-5 sm:text-xs">
                      Read guide
                      <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5 sm:h-3.5 sm:w-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            SECTION 9: FAQ ACCORDION
            ============================================================ */}
        <section className="relative border-t border-white/[0.06] bg-[#141024]/50 py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeUp} className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
                FAQ
              </p>
              <h2 className="fluid-section-title mt-2 font-bold text-[#F8FAFC]">
                Frequently asked questions.
              </h2>
            </motion.div>

            <div className="mt-10 space-y-3">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className={`overflow-hidden rounded-2xl border transition ${
                      isOpen
                        ? "border-[#8B5CF6]/45 bg-[#191629]"
                        : "border-white/[0.07] bg-[#191629]/60 hover:border-[#A78BFA]/25"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#F8FAFC] sm:px-6 sm:text-[15px]"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#A78BFA] transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <p className="border-t border-white/[0.06] px-5 pt-3.5 pb-5 text-sm leading-relaxed text-[#A8A6C2] sm:px-6">
                            {faq.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 10: FINAL CONVERSION CTA
            ============================================================ */}
        <section className="relative py-20 sm:py-28">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <motion.div
              {...fadeUp}
              className="relative overflow-hidden rounded-3xl border border-[#A78BFA]/30 bg-gradient-to-br from-[#231B45] via-[#191629] to-[#100D1C] px-6 py-14 text-center sm:px-12 sm:py-16 shadow-[0_30px_90px_-30px_rgba(139,92,246,0.5)]"
            >
              <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-[480px] -translate-x-1/2 rounded-full bg-[#8B5CF6]/35 blur-[90px]" />
              <div className="relative">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 text-xs font-semibold text-[#34D399]">
                  <Sparkles className="h-3.5 w-3.5" />
                  India&apos;s Growth Partner
                </span>
                <h2 className="fluid-section-title mt-5 font-extrabold text-[#F8FAFC]">
                  Ready to scale with {brandLabel}?
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#B4B2CC] sm:text-base">
                  Create your free account, add funds instantly via UPI, and
                  launch verified campaigns across every major platform.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    href="/register"
                    className="smm-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold sm:w-auto"
                  >
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href={buildWhatsappHref("919404674152")}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-7 py-3.5 text-sm font-semibold text-[#34D399] transition hover:bg-[#10B981]/20 sm:w-auto"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    Chat on WhatsApp
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer siteName={brandLabel} />
    </div>
  );
}
