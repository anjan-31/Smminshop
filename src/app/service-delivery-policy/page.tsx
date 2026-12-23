import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Service Delivery & Refill Policy",
  description:
    "Understand order start times, public URL requirements, refill warranty rules, and automatic refund conditions on AS IndSmm.",
  path: "/service-delivery-policy",
});

export default function ServiceDeliveryPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={webPageJsonLd({
          title: "Service Delivery Policy",
          description: "Delivery rules, refill windows, and public link requirements.",
          path: "/service-delivery-policy",
        })}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              {
                name: "Service Delivery Policy",
                path: "/service-delivery-policy",
              },
            ]}
          />
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900">
              Service Delivery Policy
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Last updated: December 2026
            </p>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  1. Public Account &amp; Link Requirement
                </h2>
                <p className="mt-1">
                  Target profiles, channels, videos, and posts must be set to{" "}
                  <strong>Public</strong> before placing an order and must
                  remain public with an unchanged username/URL until completion.
                  Orders placed on private or deleted links cannot be delivered
                  or tracked accurately.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  2. Estimated Delivery Windows
                </h2>
                <p className="mt-1">
                  Each service lists an estimated start/delivery window (such as
                  15–45 mins or 1–6 hours). Delivery speed may fluctuate during
                  external social network updates or high queue volume.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  3. Refill Warranty &amp; Overlapping Orders
                </h2>
                <p className="mt-1">
                  Do not place two separate orders for the same link
                  simultaneously, as start counts overlap and prevent accurate
                  refill calculation. Services tagged with Refill allow drop
                  requests within their listed warranty days directly from{" "}
                  <Link
                    href="/dashboard/orders"
                    className="text-indigo-600 underline"
                  >
                    Order History
                  </Link>
                  .
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  4. Partial &amp; Cancelled Refunds
                </h2>
                <p className="mt-1">
                  If an order transitions to <strong>Cancelled</strong>,{" "}
                  <strong>Refunded</strong>, or <strong>Partial</strong>, the
                  unfulfilled balance is credited automatically back to your INR
                  wallet. Review our{" "}
                  <Link
                    href="/refund-policy"
                    className="text-indigo-600 underline"
                  >
                    Refund &amp; Wallet Policy
                  </Link>{" "}
                  for full terms.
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
