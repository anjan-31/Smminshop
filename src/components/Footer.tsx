import Link from "next/link";
import { ShieldCheck, Lock, ExternalLink, Mail, ArrowUpRight } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { SocialLinks } from "./SocialLinks";

export function Footer({ siteName = "SMMin" }: { siteName?: string }) {
  return (
    <footer className="relative overflow-hidden border-t border-[#A78BFA]/15 bg-[#0B0914] text-[#A1A1BC]">
      {/* Subtle top glow hairline */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px smm-shimmer-line" />
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[640px] -translate-x-1/2 rounded-full bg-[#8B5CF6]/12 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pt-16 pb-10 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo
                alt={`${siteName} — India's Growth Partner`}
                size="lg"
                variant="dark-bg"
                showTagline
              />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#9C9AB8]">
              India&apos;s Growth Partner. A precision-engineered social media
              growth platform for creators, brands, and API resellers — billed
              transparently in INR with instant UPI rails.
            </p>

            {/* Operational status badge */}
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-3 py-1.5 text-xs font-medium text-[#10B981]">
              <span className="h-2 w-2 rounded-full bg-[#10B981] animate-pulse" />
              All API &amp; UPI systems operational
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href="https://wa.me/919404674152?text=Hello%20SMMin%20Support%2C%20I%20need%20assistance."
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#191629] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] transition hover:border-[#10B981]/60 hover:text-[#10B981]"
              >
                WhatsApp Support
                <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href="mailto:indsmmshop@gmail.com"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#191629] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] transition hover:border-[#A78BFA]/50 hover:text-[#A78BFA]"
              >
                <Mail className="h-3 w-3" />
                indsmmshop@gmail.com
              </a>
            </div>

            <SocialLinks className="mt-5" variant="dark-bg" />
          </div>

          {/* Links Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]">
                Platforms
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/services" className="transition hover:text-[#A78BFA]">
                    All Services
                  </Link>
                </li>
                <li>
                  <Link href="/instagram-services" className="transition hover:text-[#A78BFA]">
                    Instagram
                  </Link>
                </li>
                <li>
                  <Link href="/youtube-services" className="transition hover:text-[#A78BFA]">
                    YouTube
                  </Link>
                </li>
                <li>
                  <Link href="/telegram-services" className="transition hover:text-[#A78BFA]">
                    Telegram
                  </Link>
                </li>
                <li>
                  <Link href="/facebook-services" className="transition hover:text-[#A78BFA]">
                    Facebook
                  </Link>
                </li>
                <li>
                  <Link href="/tiktok-services" className="transition hover:text-[#A78BFA]">
                    TikTok
                  </Link>
                </li>
                <li>
                  <Link href="/whatsapp-services" className="transition hover:text-[#A78BFA]">
                    WhatsApp
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]">
                Platform
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/login" className="transition hover:text-[#A78BFA]">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="transition hover:text-[#A78BFA]">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="transition hover:text-[#A78BFA]">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/reseller-smm-panel" className="transition hover:text-[#A78BFA]">
                    Reseller Panel
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/api" className="transition hover:text-[#A78BFA]">
                    API v2 Docs
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" className="transition hover:text-[#A78BFA]">
                    INR Pricing
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]">
                Resources
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/blog" className="transition hover:text-[#A78BFA]">
                    Growth Blog
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="transition hover:text-[#A78BFA]">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="transition hover:text-[#A78BFA]">
                    About SMMin
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition hover:text-[#A78BFA]">
                    Contact
                  </Link>
                </li>
                <li>
                  <a
                    href="https://www.youtube.com/@AnjanZV/"
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="transition hover:text-[#A78BFA]"
                  >
                    YouTube (@AnjanZV)
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]">
                Legal &amp; Trust
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/privacy-policy" className="transition hover:text-[#A78BFA]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition hover:text-[#A78BFA]">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/refund-policy" className="transition hover:text-[#A78BFA]">
                    Refund Policy
                  </Link>
                </li>
                <li>
                  <Link href="/service-delivery-policy" className="transition hover:text-[#A78BFA]">
                    Delivery Policy
                  </Link>
                </li>
                <li>
                  <Link href="/disclaimer" className="transition hover:text-[#A78BFA]">
                    Disclaimer
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Security & Payment Verification Strip */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-[#191629]/70 px-5 py-4 text-xs">
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="https://razorpay.com/security/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#10B981] transition hover:text-[#34D399]"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Razorpay Verified Webhooks
              <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
            <a
              href="https://www.npci.org.in/what-we-do/upi/product-overview"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#A78BFA] transition hover:text-[#F8FAFC]"
            >
              <Lock className="h-4 w-4 shrink-0" />
              NPCI UPI Payment Rails
              <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
          </div>
          <span className="text-[11px] text-[#A8A6C2]">
            GPay · PhonePe · Paytm · UPI QR · Zero Password Access
          </span>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-[#A8A6C2] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {siteName} — India&apos;s Growth Partner. All rights reserved.
          </p>
          <p>
            Not affiliated with Instagram, Meta, YouTube, Google, Telegram, TikTok, or X.
          </p>
        </div>
      </div>
    </footer>
  );
}
