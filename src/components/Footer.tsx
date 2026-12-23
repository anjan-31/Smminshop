import Link from "next/link";
import { ShieldCheck, Lock, ExternalLink, Mail } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { SocialLinks } from "./SocialLinks";

export function Footer({ siteName = "IND SMM" }: { siteName?: string }) {
  return (
    <footer className="border-t border-sky-500/30 bg-[#020b24] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandLogo
                alt={`${siteName} — India's Social Media Growth Partner`}
                size="lg"
                variant="dark-bg"
              />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              SMM Panel India by {siteName} — main Instagram &amp; social services
              provider for retail buyers, creators, and API resellers.
            </p>
            <div className="mt-4 flex items-start gap-2 text-xs text-sky-300">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[9px] font-black text-emerald-300">
                OTP
              </span>
              Instagram follows, YouTube subscriptions, and Gmail sign-in are
              one-time login rewards. The dashboard shows when each was credited.
            </div>
            <SocialLinks className="mt-4" variant="dark-bg" />
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              SMM Service Hubs
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/services" className="hover:text-amber-300">
                  Full SMM Rate Card
                </Link>
              </li>
              <li>
                <Link href="/instagram-services" className="hover:text-amber-300">
                  Instagram Services India
                </Link>
              </li>
              <li>
                <Link href="/youtube-services" className="hover:text-amber-300">
                  YouTube Views &amp; Watch Hours
                </Link>
              </li>
              <li>
                <Link href="/telegram-services" className="hover:text-amber-300">
                  Telegram Channel Services
                </Link>
              </li>
              <li>
                <Link href="/facebook-services" className="hover:text-amber-300">
                  Facebook Page Services
                </Link>
              </li>
              <li>
                <Link href="/whatsapp-services" className="hover:text-amber-300">
                  WhatsApp Channel Services
                </Link>
              </li>
              <li>
                <Link href="/tiktok-services" className="hover:text-amber-300">
                  TikTok Growth Services
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Resources
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/pricing" className="hover:text-amber-300">
                  Wholesale INR Pricing
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-amber-300">
                  SMM Growth Blog
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-amber-300">
                  SMM Panel FAQ
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-amber-300">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-amber-300">
                  Contact &amp; Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Platform Access
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/login" className="hover:text-amber-300">
                  Client Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-amber-300">
                  Create Free Account
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-amber-300">
                  User Dashboard
                </Link>
              </li>
              <li>
                <Link href="/reseller-smm-panel" className="hover:text-amber-300">
                  Reseller SMM Panel India
                </Link>
              </li>
              <li>
                <Link href="/dashboard/api" className="hover:text-amber-300">
                  Reseller API v2 Docs
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Trust &amp; Policies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/privacy-policy" className="hover:text-amber-300">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-amber-300">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-amber-300">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/service-delivery-policy"
                  className="hover:text-amber-300"
                >
                  Service Delivery Policy
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-amber-300">
                  Disclaimer
                </Link>
              </li>
            </ul>
            <div className="mt-4 flex items-start gap-2 text-xs text-emerald-300">
              <ShieldCheck className="mt-0.5 w-4 h-4 shrink-0" />
              <a
                href="https://razorpay.com/security/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-w-0 flex-wrap items-center gap-1 break-words hover:underline"
              >
                Razorpay Webhook Security
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
            <div className="mt-1.5 flex items-start gap-2 text-xs text-sky-200">
              <Lock className="mt-0.5 w-4 h-4 shrink-0" />
              <a
                href="https://www.npci.org.in/what-we-do/upi/product-overview"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-w-0 flex-wrap items-center gap-1 break-words hover:underline"
              >
                NPCI UPI Payment Rails
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
            <div className="mt-2.5 flex items-start gap-2 text-xs font-semibold text-emerald-300">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0"
              >
                <path d="M12.04 2C6.51 2 2 6.48 2 12c0 1.98.58 3.91 1.67 5.56L2.02 22l4.59-1.51A9.98 9.98 0 0 0 12.04 22c5.52 0 10-4.48 10-10S17.56 2 12.04 2Zm5.82 14.13c-.24.68-1.42 1.3-1.97 1.38-.51.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.3-5.07-4.5-.15-.2-1.21-1.6-1.21-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.15.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.08.13.08.73-.17 1.41Z" />
              </svg>
              <a
href="https://wa.me/919404674152?text=Hello%20IND%20SMM%20Support%2C%20I%20need%20assistance."
target="_blank"
rel="noopener noreferrer nofollow"
                className="min-w-0 break-words hover:text-emerald-200 hover:underline"
              >
                WhatsApp Support: +91 94046 74152
              </a>
            </div>
            <div className="mt-2 flex items-start gap-2 text-xs font-semibold text-sky-200">
              <Mail className="mt-0.5 h-4 w-4 shrink-0" />
              <a
                href="mailto:indsmmshop@gmail.com"
                className="min-w-0 break-all hover:text-amber-300 hover:underline"
              >
                indsmmshop@gmail.com
              </a>
            </div>
            <div className="mt-2 flex items-start gap-2 text-xs font-semibold text-rose-300">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0"
              >
                <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58zM9.75 15.02V8.98L15.5 12l-5.75 3.02z" />
              </svg>
              <a
                href="https://www.youtube.com/@AnjanZV/"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="min-w-0 break-words hover:text-amber-300 hover:underline"
              >
                YouTube: @AnjanZV (₹5 Bonus)
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-sky-500/20 pt-8 text-xs text-slate-300 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {siteName}. All rights reserved.
          </p>
          <p>
            India&apos;s Social Media Growth Partner. Not affiliated with
            Instagram, Meta, YouTube, Google, Telegram, TikTok, or X.
          </p>
        </div>
      </div>
    </footer>
  );
}
