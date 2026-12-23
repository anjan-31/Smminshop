import Link from "next/link";
import { ShieldCheck, Wallet, Code2, Headphones, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, SITE_NAME, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: `About ${SITE_NAME} — SMM Platform India`,
  description:
    "Learn about IND SMM: our mission for transparent INR SMM pricing, Razorpay-verified UPI deposits, no-password order safety, and Reseller API v2.",
  path: "/about",
  keywords: ["About IND SMM", "SMM Panel India", "SMM Provider India"],
});

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={webPageJsonLd({
          title: `About ${SITE_NAME}`,
          description:
            "Transparent SMM Panel India built for creators, agencies, and resellers.",
          path: "/about",
        })}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ name: "About Us", path: "/about" }]} />

          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10 space-y-8">
            <header>
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Our Identity &amp; Standards
              </span>
              <h1 className="mt-2 text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900 sm:text-4xl">
                About {SITE_NAME} — Built for India&apos;s Creator &amp; Agency Ecosystem
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                {SITE_NAME} is a modern Social Media Marketing (SMM) SaaS platform
                engineered specifically for Indian content creators, D2C brands,
                digital marketing agencies, and automated reseller panels. Instead
                of forcing users into opaque USD currency conversions or manual
                WhatsApp deposits, every wallet ledger, order calculation, and
                API endpoint operates transparently in Indian Rupees (INR).
              </p>
            </header>

            <section className="grid gap-5 sm:grid-cols-2">
              {[
                {
                  icon: Wallet,
                  title: "Verified Indian Payment Rails",
                  desc: "UPI, Google Pay, PhonePe, Paytm, and QR deposits are verified server-side via Razorpay API and HMAC webhooks with duplicate transaction prevention.",
                },
                {
                  icon: ShieldCheck,
                  title: "Zero-Password Security",
                  desc: "Orders only require public post, video, or profile links. We never request your Instagram, YouTube, or Facebook passwords.",
                },
                {
                  icon: Code2,
                  title: "Automated Reseller API v2",
                  desc: "Child panels and agencies connect via rate-limited API keys supporting service discovery, single/batch status tracking, and refill requests.",
                },
                {
                  icon: Headphones,
                  title: "Accountable Support & Refunds",
                  desc: "Unfulfilled balances on cancelled or partial orders are returned automatically to your wallet ledger alongside Order-ID-linked support tickets.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
                >
                  <item.icon className="h-5 w-5 text-indigo-600" />
                  <h2 className="mt-3 text-base font-bold text-slate-900">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {item.desc}
                  </p>
                </div>
              ))}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs leading-relaxed text-slate-600">
              <strong className="text-slate-900">Independence Notice:</strong>{" "}
              {SITE_NAME} is an independent software and marketing automation
              platform. We are not officially partnered with, endorsed by, or
              affiliated with Instagram, Meta, Facebook, YouTube, Google,
              Telegram, TikTok, X (Twitter), LinkedIn, Snapchat, Spotify, or
              Pinterest. See our{" "}
              <Link href="/disclaimer" className="text-indigo-600 underline">
                Disclaimer
              </Link>{" "}
              and{" "}
              <Link
                href="/service-delivery-policy"
                className="text-indigo-600 underline"
              >
                Service Delivery Policy
              </Link>{" "}
              for full details.
            </section>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-5 py-3 text-xs font-bold text-white"
              >
                Explore Wholesale Services
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                Contact Support
              </Link>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
