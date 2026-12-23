import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ServicesCatalogClient } from "@/components/ServicesCatalogClient";
import { getPublicCatalog } from "@/lib/catalog";
import { PLATFORM_SEO_LIST } from "@/lib/platformsSeo";
import { buildMetadata, serviceCatalogJsonLd, webPageJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "SMM Services & Wholesale INR Price List",
  description:
    "Compare wholesale INR SMM Panel services across Instagram, YouTube, Telegram, Facebook, TikTok & X with min/max bounds, delivery estimates & refill tags.",
  path: "/services",
  keywords: [
    "SMM Panel Services",
    "Cheapest SMM Panel India",
    "Bulk SMM Services",
    "Wholesale SMM Panel",
    "SMM Panel Price List INR",
  ],
});

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const { services, isDemoFallback } = await getPublicCatalog();

  const schemaList = [
    webPageJsonLd({
      title: "SMM Panel Services & Wholesale INR Price List",
      description:
        "Browse wholesale INR SMM services across 11 social networks.",
      path: "/services",
    }),
    serviceCatalogJsonLd({
      name: "IND SMM Wholesale Social Media Marketing Services",
      description:
        "Automated wholesale SMM services in Indian Rupees across 11 platforms.",
      path: "/services",
      serviceType: "Social Media Marketing Panel",
      offers: services.slice(0, 10).map((s) => ({
        name: s.name,
        pricePer1000: s.pricePer1000,
      })),
    }),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <JsonLd data={schemaList} />
      <Navbar />
      <main className="flex-1 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ name: "Services", path: "/services" }]} />

          <div className="max-w-3xl">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900 sm:text-4xl">
              SMM Services &amp; Wholesale INR Rates
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              Compare live wholesale pricing per 1,000 units in INR across 11
              social networks. Every listing shows minimum/maximum bounds,
              estimated delivery windows, and refill availability.
            </p>
          </div>

          <ServicesCatalogClient
            initialServices={services}
            isDemoFallback={isDemoFallback}
            activePlatform="All"
            initialQuery={typeof q === "string" ? q.slice(0, 100) : ""}
          />

          <section className="mt-12 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
            <h2 className="text-lg font-extrabold text-slate-900">
              Dedicated Platform Directories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Explore dedicated pricing, service rules, and FAQs by network:
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {PLATFORM_SEO_LIST.map((p) => (
                <Link
                  key={p.slug}
                  href={`/services/${p.slug}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                >
                  {p.platform} SMM Panel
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
