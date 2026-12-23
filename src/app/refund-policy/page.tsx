import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, SITE_NAME, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Refund & Wallet Balance Policy",
  description:
    "How wallet deposits, automatic refunds for cancelled/partial orders, and refill warranties work on AS IndSmm.",
  path: "/refund-policy",
});

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={webPageJsonLd({
          title: `Refund & Wallet Policy — ${SITE_NAME}`,
          description: "Wallet balance, cancellation refund, and refill warranty policy.",
          path: "/refund-policy",
        })}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ name: "Refund Policy", path: "/refund-policy" }]}
          />
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900">
              Refund &amp; Wallet Policy
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Last updated: December 2026
            </p>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  1. Wallet Balance Credits
                </h2>
                <p className="mt-1">
                  Once funds are deposited via Razorpay (UPI, GPay, PhonePe,
                  Paytm, or QR) and credited to your wallet, they are available
                  immediately for ordering any service on the panel. Wallet
                  deposits are generally non-reversible to bank accounts once
                  verified.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  2. Cancelled &amp; Partial Order Refunds
                </h2>
                <p className="mt-1">
                  If an order is Cancelled, Refunded, or marked Partial, the
                  undelivered portion is automatically calculated and refunded
                  back into your wallet balance immediately.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  3. Refill Guarantee
                </h2>
                <p className="mt-1">
                  Services tagged with Refill support drop recovery within the
                  stated refill window, provided the target link remains public
                  and unchanged.
                </p>
              </section>
            </div>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">4. Refill Requests</h2>
                <p className="mt-1">
                  Refill-tagged services support drop recovery within the stated warranty window, provided the target link remains public and unchanged. Refill requests are submitted directly from Order History.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">5. Dispute Resolution</h2>
                <p className="mt-1">
                  If you believe a refund calculation is incorrect, open a support ticket with your Order ID and transaction reference. Our team reviews ledger entries and resolves discrepancies transparently.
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
