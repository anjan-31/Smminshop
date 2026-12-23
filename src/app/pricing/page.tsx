import Link from "next/link";
import { CheckCircle2, ArrowRight, Wallet, QrCode, Smartphone } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getHomepageCatalogSnapshot } from "@/lib/catalog";
import { PLATFORM_SEO_LIST } from "@/lib/platformsSeo";
import { buildMetadata, faqJsonLd, webPageJsonLd } from "@/lib/seo";
import { formatInr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Cheap SMM Panel India — INR Rates, UPI & No Monthly Fees",
  description:
    "Cheap SMM Panel India pricing in INR: pay-as-you-go rates per 1,000 units, SMM Panel with UPI top-ups via Razorpay, and zero monthly fees.",
  path: "/pricing",
  keywords: [
    "Cheap SMM Panel India",
    "SMM Panel with UPI",
    "SMM Panel Pricing INR",
    "Affordable SMM Panel India",
  ],
});

const PRICING_FAQS = [
  {
    question: "What makes an SMM Panel cheap in India — the headline rate or the total cost?",
    answer:
      "Compare the full per-1,000 INR rate after any USD conversion, plus minimum order size, refill terms, and refund handling. IndSmm bills directly in INR with no monthly subscription, so the rate shown before checkout is the amount deducted from your wallet.",
  },
  {
    question: "Can I add funds with UPI, Google Pay, PhonePe, or Paytm?",
    answer:
      "Yes. This is an SMM Panel with UPI wallet top-ups processed through Razorpay. Deposits are credited only after server-side signature and webhook verification, which protects against duplicate or failed credits.",
  },
  {
    question: "Is there a monthly fee or minimum monthly spend?",
    answer:
      "No. Registration is free and you pay strictly per order from your INR wallet balance. Rates, minimum/maximum quantities, estimated delivery, and refill availability are shown on each service before you confirm.",
  },
];

export default async function PricingPage() {
  const { minRate } = await getHomepageCatalogSnapshot();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={[
          webPageJsonLd({
            title: "Cheap SMM Panel India — Wholesale INR Pricing with UPI",
            description: "Pay-as-you-go wholesale INR SMM Panel pricing with UPI top-ups and no monthly fees.",
            path: "/pricing",
          }),
          faqJsonLd(PRICING_FAQS),
        ]}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ name: "Pricing", path: "/pricing" }]} />

          <div className="max-w-3xl">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900 sm:text-4xl">
              Cheap SMM Panel India — Wholesale INR Pricing, No Monthly Fees
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              No monthly plans or hidden markups. Register free, add funds via
              UPI, Google Pay, PhonePe, Paytm, or QR Code, and pay per 1,000
              units{" "}
              {minRate !== null ? (
                <>
                  starting from{" "}
                  <strong className="text-slate-900">{formatInr(minRate)}</strong>
                  .
                </>
              ) : (
                "at transparent pay-as-you-go wholesale INR wallet rates."
              )}
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {[
              {
                name: "Creator Starter",
                price: "Pay-As-You-Go",
                highlight: false,
                desc: "For individual creators, influencers, and new YouTube or Instagram channels.",
                items: [
                  "Free account signup with mobile OTP or Google",
                  "Rates displayed transparently in INR per 1,000",
                  "Refill warranties visible before confirming order",
                  "Automatic refunds for cancelled orders",
                ],
                cta: "Browse Services",
                href: "/services",
              },
              {
                name: "Agency Pro",
                price: "Wholesale INR",
                highlight: true,
                desc: "For marketing teams managing ongoing multi-client retainers across India.",
                items: [
                  "Single wallet across 11 social media networks",
                  "Coupon code support & order-linked tickets",
                  "Instant Razorpay UPI, GPay, PhonePe & Paytm ledger",
                  "Referral commission rewards on invited clients",
                ],
                cta: "Create Free Account",
                href: "/register",
              },
              {
                name: "Reseller API v2",
                price: "API Included",
                highlight: false,
                desc: "For child panels and developers automating high-volume order routing.",
                items: [
                  "Standard POST /api/v2 JSON & form endpoints",
                  "Rate-limited API key + usage telemetry logs",
                  "Batch multi-order status & refill triggers",
                  "Zero extra fee for API access",
                ],
                cta: "Open API Docs",
                href: "/dashboard/api",
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`flex flex-col justify-between rounded-3xl p-5 sm:p-7 ${
                  tier.highlight
                    ? "gradient-primary text-white shadow-xl"
                    : "border border-slate-200 bg-white text-slate-900 shadow-xs"
                }`}
              >
                <div>
                  <div
                    className={`text-xs font-bold uppercase tracking-wider ${
                      tier.highlight ? "text-white" : "text-indigo-600"
                    }`}
                  >
                    {tier.name}
                  </div>
                  <div className="mt-2 text-3xl font-extrabold">{tier.price}</div>
                  <p
                    className={`mt-2 text-sm ${
                      tier.highlight ? "text-white" : "text-slate-600"
                    }`}
                  >
                    {tier.desc}
                  </p>
                  <ul className="mt-6 space-y-3 text-sm">
                    {tier.items.map((it) => (
                      <li key={it} className="flex items-start gap-2">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            tier.highlight ? "text-emerald-300" : "text-emerald-600"
                          }`}
                        />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={tier.href}
                  className={`mt-8 inline-flex items-center justify-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-bold ${
                    tier.highlight
                      ? "bg-white text-indigo-700 hover:bg-indigo-50"
                      : "bg-slate-900 text-white hover:bg-indigo-600"
                  }`}
                >
                  {tier.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>

          <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
            <h2 className="text-lg font-extrabold text-slate-900">
              Accepted Indian Payment Methods
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Every deposit is verified server-side via Razorpay signatures and
              webhooks before wallet funds are credited.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {[
                { label: "UPI Intent / ID", icon: Smartphone },
                { label: "Google Pay", icon: Wallet },
                { label: "PhonePe", icon: Smartphone },
                { label: "Paytm", icon: Wallet },
                { label: "Merchant QR Code", icon: QrCode },
              ].map((m) => (
                <span
                  key={m.label}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800"
                >
                  <m.icon className="h-4 w-4 text-indigo-600" />
                  {m.label}
                </span>
              ))}
            </div>
          </section>

          <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-extrabold text-slate-900">
              Cheap SMM Panel India — Pricing &amp; UPI Questions
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {PRICING_FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-5"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    {faq.question}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-extrabold text-slate-900">
              Explore Rate Cards by Social Platform
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {PLATFORM_SEO_LIST.map((p) => (
                <Link
                  key={p.slug}
                  href={`/services/${p.slug}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                >
                  {p.platform} Rates
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
