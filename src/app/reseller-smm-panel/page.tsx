import Link from "next/link";
import { ArrowRight, Code2, ShieldCheck, Wallet, Zap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getHomepageCatalogSnapshot } from "@/lib/catalog";
import {
  buildMetadata,
  faqJsonLd,
  howToJsonLd,
  serviceCatalogJsonLd,
  SITE_URL,
  webPageJsonLd,
} from "@/lib/seo";
import { formatInr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Reseller SMM Panel India — SMM Panel API v2 in INR",
  description:
    "Reseller SMM Panel India with SMM Panel API v2 automation over POST /api/v2, wholesale INR wallet billing, Razorpay UPI deposits & child-panel order sync.",
  path: "/reseller-smm-panel",
  keywords: [
    "Reseller SMM Panel India",
    "SMM Panel API India",
    "Wholesale SMM Panel",
    "Child Panel API v2",
  ],
});

const RESELLER_FAQS = [
  {
    question: "Is the IND SMM PANEL Reseller API compatible with child panels?",
    answer:
      "Yes. POST /api/v2 accepts standard application/x-www-form-urlencoded and JSON parameters (`key`, `action`, `service`, `link`, `quantity`, `order`, `orders`) matching industry-standard SMM panel scripts.",
  },
  {
    question: "How are reseller wallet deposits and automatic refunds processed?",
    answer:
      "Fund your reseller account in INR via UPI, Google Pay, PhonePe, Paytm, or QR through Razorpay. Any cancelled or partial upstream delivery refunds unspent balance cleanly to your wallet.",
  },
  {
    question: "Are rate updates reflected automatically in API action=services?",
    answer:
      "Yes. Active wholesale catalog rates and min/max bounds sync automatically in MongoDB so API resellers always receive current INR service feeds.",
  },
  {
    question: "How much does the SMM Panel API cost for resellers?",
    answer:
      "API access is included with a free account — generate a key in Dashboard -> Reseller API at no extra fee. You fund the same INR wallet via UPI/Razorpay and pay only the wholesale rate of each order placed through action=add.",
  },
];

export default async function ResellerSmmPanelPage() {
  const snapshot = await getHomepageCatalogSnapshot();

  const schemas = [
    webPageJsonLd({
      title: "Reseller SMM Panel India — API v2",
      description:
        "Automate child panels and agency storefronts with wholesale INR billing and POST /api/v2 endpoints.",
      path: "/reseller-smm-panel",
    }),
    serviceCatalogJsonLd({
      name: "Reseller SMM Panel API v2 Infrastructure",
      description:
        "Wholesale SMM Reseller API India supporting automated service feeds, order forwarding, refills, and status webhooks.",
      path: "/reseller-smm-panel",
      serviceType: "SMM Reseller API Platform",
    }),
    howToJsonLd({
      name: "How to Connect Your Panel to IND SMM PANEL API v2",
      description: "Three quick steps to integrate automated wholesale INR SMM reselling.",
      steps: [
        {
          name: "Generate a Reseller API Key",
          text: "Create a free account and generate an API key inside Dashboard -> Reseller API.",
        },
        {
          name: "Fetch Live Service Feeds",
          text: "Call POST /api/v2 with action=services to pull current INR rates and service IDs.",
        },
        {
          name: "Automate Orders & Status Sync",
          text: "Send action=add to place orders and poll action=status or trigger action=refill cleanly.",
        },
      ],
    }),
    faqJsonLd(RESELLER_FAQS),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd data={schemas} />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
          <Breadcrumbs
            items={[
              { name: "Reseller SMM Panel", path: "/reseller-smm-panel" },
            ]}
          />

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              <Code2 className="h-3.5 w-3.5 shrink-0" />
              B2B Wholesale Infrastructure
            </span>
            <h1 className="mt-4 text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900 sm:text-4xl">
              Reseller SMM Panel India &amp; SMM Panel API (API v2)
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Run your own SMM storefront or agency portal powered by AS IndSmm.
              Connect seamlessly over HTTPS to{" "}
              <code className="break-all rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold">
                POST {SITE_URL}/api/v2
              </code>{" "}
              across <strong>{snapshot.totalCount || "live"}</strong> active INR
              services{" "}
              {snapshot.minRate !== null
                ? `starting from ${formatInr(snapshot.minRate)} / 1K.`
                : "at wholesale INR wallet rates."}
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <Wallet className="h-5 w-5 text-indigo-600" />
                <h2 className="mt-2 text-sm font-extrabold text-slate-900">
                  Direct INR Settlement
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Avoid USD card FX fees by topping up directly via UPI, GPay,
                  PhonePe &amp; Paytm.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <Zap className="h-5 w-5 text-indigo-600" />
                <h2 className="mt-2 text-sm font-extrabold text-slate-900">
                  Rate-Limited API Security
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  SHA-256 hashed keys, instant key regeneration, and full per-key
                  request telemetry logs.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <ShieldCheck className="h-5 w-5 text-indigo-600" />
                <h2 className="mt-2 text-sm font-extrabold text-slate-900">
                  Automated Partial Refunds
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Proportional INR wallet refunds for cancelled or partial
                  upstream deliveries.
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-6 py-3 text-xs font-bold text-white shadow-sm"
              >
                Register &amp; Generate API Key
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard/api"
                className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-6 py-3 text-xs font-bold text-slate-800 hover:bg-white"
              >
                Open Interactive API Docs
              </Link>
            </div>
          </section>

          <section className="rounded-3xl bg-slate-900 p-5 text-white sm:p-10">
            <h2 className="text-xl font-extrabold">
              SMM Panel API India — Supported POST /api/v2 Reseller Actions
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Drop-in JSON and URL-encoded form parameters for Indian resellers &amp; developers.
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-2 text-xs">
              <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 min-w-0">
                <h3 className="font-bold text-indigo-300">
                  Catalog &amp; Balance Endpoints
                </h3>
                <ul className="mt-2 space-y-1.5 text-slate-300">
                  <li>
                    <code className="text-white">action=balance</code> — Current INR wallet balance
                  </li>
                  <li>
                    <code className="text-white">action=services</code> — Full live rate, min/max &amp; refill feed
                  </li>
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 min-w-0">
                <h3 className="font-bold text-indigo-300">
                  Order, Status &amp; Refill Automation
                </h3>
                <ul className="mt-2 space-y-1.5 text-slate-300">
                  <li>
                    <code className="text-white">action=add</code> — Place order with instant wallet debit
                  </li>
                  <li>
                    <code className="text-white">action=status</code> /{" "}
                    <code className="text-white">action=refill</code> /{" "}
                    <code className="text-white">action=cancel</code>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-10">
            <h2 className="text-xl font-extrabold text-slate-900">
              Reseller API &amp; Wholesale Panel FAQ
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {RESELLER_FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-5"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    {faq.question}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-5">
              <Link
                href="/blog/smm-panel-reseller-business-guide"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:border-indigo-300"
              >
                Read the Reseller Business Guide
              </Link>
              <Link
                href="/instagram-services"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300"
              >
                Instagram Services India
              </Link>
              <Link
                href="/youtube-services"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300"
              >
                YouTube Services India
              </Link>
              <Link
                href="/services"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300"
              >
                Browse Full INR Catalog
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
