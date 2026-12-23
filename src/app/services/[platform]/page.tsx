import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PlatformIcon } from "@/components/PlatformBadge";
import { ServicesCatalogClient } from "@/components/ServicesCatalogClient";
import { getPublicCatalog } from "@/lib/catalog";
import {
  getPlatformSeoBySlug,
  PLATFORM_SEO_LIST,
} from "@/lib/platformsSeo";
import {
  buildMetadata,
  faqJsonLd,
  serviceCatalogJsonLd,
  webPageJsonLd,
} from "@/lib/seo";
import { getServiceDisplayRate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return PLATFORM_SEO_LIST.map((p) => ({ platform: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ platform: string }>;
}): Promise<Metadata> {
  const { platform: slug } = await params;
  const cfg = getPlatformSeoBySlug(slug);
  if (!cfg) {
    return buildMetadata({
      title: "Platform Not Found",
      description: "Requested SMM platform category was not found.",
      path: `/services/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: cfg.seoTitle,
    description: cfg.metaDescription,
    path: `/services/${cfg.slug}`,
    keywords: cfg.keywords,
  });
}

export default async function PlatformServicesPage({
  params,
}: {
  params: Promise<{ platform: string }>;
}) {
  const { platform: slug } = await params;
  const cfg = getPlatformSeoBySlug(slug);
  if (!cfg) {
    notFound();
  }

  const { services, isDemoFallback } = await getPublicCatalog(cfg.platform);

  const schemas = [
    webPageJsonLd({
      title: cfg.seoTitle,
      description: cfg.metaDescription,
      path: `/services/${cfg.slug}`,
    }),
    serviceCatalogJsonLd({
      name: `${cfg.platform} SMM Services`,
      description: cfg.metaDescription,
      path: `/services/${cfg.slug}`,
      serviceType: `${cfg.platform} Social Media Marketing`,
      offers: services.slice(0, 8).map((s) => ({
        name: s.name,
        pricePer1000: getServiceDisplayRate(s).price,
      })),
    }),
    ...(cfg.faqs.length > 0 ? [faqJsonLd(cfg.faqs)] : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd data={schemas} />
      <Navbar />
      <main className="flex-1 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { name: "Services", path: "/services" },
              { name: cfg.platform, path: `/services/${cfg.slug}` },
            ]}
          />

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-3xl min-w-0">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                  <PlatformIcon platform={cfg.platform} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{cfg.platform} Growth Catalog (INR)</span>
                </div>
                <h1 className="mt-3 text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900 sm:text-4xl">
                  {cfg.h1}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {cfg.intro}
                </p>

                <ul className="mt-4 space-y-2 text-xs font-semibold text-slate-700 sm:text-sm">
                  {cfg.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

              <div className="mt-6 space-y-3 text-sm leading-relaxed text-slate-600 sm:text-base max-w-3xl">
                <p>
                  Orders are priced transparently per 1,000 units in
                  Indian Rupees, with minimum and maximum quantities, estimated
                  delivery windows, and refill availability shown clearly before
                  you confirm any wallet deduction.
                </p>
                <p>
                  To place an order, create a free account, add funds via UPI,
                  Google Pay, PhonePe, Paytm, or QR through Razorpay, open the
                  live rate table for {cfg.platform}, paste your public profile,
                  post, video, or channel link, enter the desired quantity within
                  the listed bounds, and track progress and start counts from your
                  Order History dashboard.
                </p>
                <p>
                  New to ordering {cfg.platform} services? Compare starting
                  rates on the{" "}
                  <Link href="/pricing" className="font-bold text-indigo-700 hover:underline">
                    wholesale INR pricing page
                  </Link>
                  {["instagram", "youtube", "telegram", "facebook", "tiktok"].includes(cfg.slug) && (
                    <>
                      , and read the{" "}
                      <Link
                        href={`/${cfg.slug}-services`}
                        className="font-bold text-indigo-700 hover:underline"
                      >
                        {cfg.platform} services guide for India
                      </Link>{" "}
                      for ordering checklists
                    </>
                  )}
                  .
                </p>
              </div>
            </div>

              <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:shrink-0">
                <Link
                  href="/register"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl gradient-primary px-5 py-3 text-xs font-bold text-white shadow-sm"
                >
                  Start {cfg.platform} Order
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
                <Link
                  href="/services"
                  className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-white"
                >
                  View All 11 Platforms
                </Link>
              </div>
            </div>
          </section>

          <section className="mt-6">
            <h2 className="sr-only">
              Available {cfg.platform} SMM Packages and Rates
            </h2>
            <ServicesCatalogClient
              initialServices={services}
              isDemoFallback={isDemoFallback}
              activePlatform={cfg.platform}
              lockPlatform
            />
          </section>

          {cfg.faqs.length > 0 && (
            <section className="mt-12 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
              <h2 className="text-xl font-extrabold text-slate-900">
                {cfg.platform} SMM Panel Questions &amp; Answers
              </h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {cfg.faqs.map((faq) => (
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
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
