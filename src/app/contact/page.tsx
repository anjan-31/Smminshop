import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ContactClient } from "@/components/ContactClient";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, SITE_NAME, localBusinessJsonLd, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Contact 24/7 Support & Reseller Desk",
  description:
    "Reach IND SMM support for bulk agency rates, Reseller API v2 integration help, or UPI/Razorpay payment reconciliation across India.",
  path: "/contact",
  keywords: ["Contact IND SMM", "SMM Panel Support India"],
});

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={[
          webPageJsonLd({
            title: `Contact Support — ${SITE_NAME}`,
            description: "24/7 support and reseller desk for IND SMM India.",
            path: "/contact",
          }),
          localBusinessJsonLd(),
        ]}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ name: "Contact", path: "/contact" }]} />
          <div className="text-center max-w-2xl mx-auto">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900 sm:text-4xl">
              Contact Support &amp; Reseller Desk
            </h1>
            <p className="mt-3 text-slate-600">
              Questions about bulk reseller discounts, custom API rates, or
              payment reconciliation? Send us a note directly.
            </p>
          </div>
          <ContactClient />
          <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
            <h2 className="text-lg font-extrabold text-slate-900">
              How Our Support Desk Helps
            </h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                Our support team assists Indian creators, digital marketing
                agencies, and API resellers with bulk rate inquiries, UPI or
                Razorpay payment reconciliation, order tracking, refill requests,
                and Reseller API v2 integration. Every ticket is linked directly
                to your Order ID or transaction reference so issues can be
                investigated quickly and accurately.
              </p>
              <p>
                For fastest resolution, include your registered email, the
                relevant Order ID or Razorpay payment reference, and a short
                description of the issue. Custom agency rate discussions and
                reseller integration questions are handled by our dedicated
                reseller desk and typically require a brief onboarding review.
              </p>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
