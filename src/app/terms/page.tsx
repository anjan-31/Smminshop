import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, SITE_NAME, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Terms & Conditions of Service",
  description:
    "Platform usage guidelines, public URL rules, order execution standards, and reseller API usage terms for AS IndSmm.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={webPageJsonLd({
          title: `Terms & Conditions — ${SITE_NAME}`,
          description: "Platform usage terms and reseller API rules.",
          path: "/terms",
        })}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ name: "Terms & Conditions", path: "/terms" }]}
          />
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900">
              Terms &amp; Conditions
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Last updated: December 2026
            </p>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  1. Platform Usage
                </h2>
                <p className="mt-1">
                  By creating an account, you agree to submit only public links
                  that comply with applicable laws and third-party platform
                  guidelines. Target profiles/posts must remain public until
                  order completion.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  2. Order Execution &amp; Rates
                </h2>
                <p className="mt-1">
                  Estimated delivery times and service descriptions reflect
                  historical averages. Do not place overlapping orders for the
                  same link simultaneously, as start counts cannot be separated.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  3. Account Responsibility &amp; API Limits
                </h2>
                <p className="mt-1">
                  Reseller API users must respect per-minute rate limits and
                  keep API keys confidential. Accounts involved in chargeback
                  abuse or fraudulent activity may be suspended.
                </p>
              </section>
            </div>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">4. Service Limitations</h2>
                <p className="mt-1">
                  Estimated delivery windows reflect historical averages and may vary during external platform updates or high queue volume. We do not guarantee algorithmic virality, monetization approvals, or permanent immunity from platform cleanups.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">5. Refunds &amp; Disputes</h2>
                <p className="mt-1">
                  Cancelled or partial orders trigger automatic INR wallet refunds as described in our Refund &amp; Wallet Policy. Abuse, chargeback fraud, or violation of these terms may result in account suspension.
                </p>
              </section>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
