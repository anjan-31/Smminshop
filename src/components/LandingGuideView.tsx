import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, RefreshCw } from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { Breadcrumbs } from "./Breadcrumbs";
import { JsonLd } from "./JsonLd";
import { PlatformIcon } from "./PlatformBadge";
import { PublicServiceDTO } from "@/lib/catalog";
import { ServiceLandingGuide } from "@/lib/landingGuidesData";
import { faqJsonLd, serviceCatalogJsonLd, webPageJsonLd } from "@/lib/seo";
import {
  formatInr,
  formatNumber,
  getServiceDisplayRate,
  isServiceRefillEnabled,
} from "@/lib/utils";

export function LandingGuideView({
  guide,
  totalCount,
  minRate,
  topServices,
}: {
  guide: ServiceLandingGuide;
  totalCount: number;
  minRate: number | null;
  topServices: PublicServiceDTO[];
}) {
  const schemas = [
    webPageJsonLd({
      title: guide.seoTitle,
      description: guide.metaDescription,
      path: `/${guide.slug}`,
    }),
    serviceCatalogJsonLd({
      name: `${guide.platform} SMM Services India`,
      description: guide.metaDescription,
      path: `/${guide.slug}`,
      serviceType: `${guide.platform} Social Media Marketing Panel`,
      offers: topServices.slice(0, 6).map((s) => ({
        name: s.name,
        pricePer1000: getServiceDisplayRate(s).price,
      })),
    }),
    faqJsonLd(guide.faqs),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd data={schemas} />
      <Navbar />
      <main className="flex-1 py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
          <Breadcrumbs
            items={[
              { name: "Services", path: "/services" },
              { name: guide.h1.split("—")[0].trim(), path: `/${guide.slug}` },
            ]}
          />

          {/* HERO BANNER */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-3xl min-w-0">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-bold text-indigo-700">
                  <PlatformIcon platform={guide.platform} className="w-4 h-4 shrink-0" />
                  <span className="break-words">{guide.badge}</span>
                </div>
                <h1 className="mt-4 text-[clamp(1.6rem,5vw,2.25rem)] font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  {guide.h1}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {guide.heroSummary}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-4 text-xs font-bold text-slate-700 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                    {totalCount} Active {guide.platform} Services
                  </span>
                  {minRate !== null && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                      Starting from {formatInr(minRate)} / 1,000
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                    No Social Password Required
                  </span>
                </div>
              </div>

              <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:shrink-0">
                <Link
                  href="/register"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl gradient-primary px-6 py-3 text-xs font-bold text-white shadow-sm"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
                <Link
                  href={`/services/${guide.catalogSlug}`}
                  className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-6 py-2.5 text-xs font-bold text-slate-800 hover:bg-white"
                >
                  Open Live Rate Table
                </Link>
              </div>
            </div>
          </section>

          {/* LIVE TOP RATE CARDS */}
          {topServices.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Live Wholesale {guide.platform} Packages (INR)
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                    Top active options synced automatically in Indian Rupees. View full filtering inside the interactive catalog.
                  </p>
                </div>
                <Link
                  href={`/services/${guide.catalogSlug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline sm:text-sm"
                >
                  Browse all {totalCount} services
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              </div>

              <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3 min-w-[180px]">Service Name</th>
                      <th className="px-4 py-3 whitespace-nowrap">Rate / 1K</th>
                      <th className="px-4 py-3 whitespace-nowrap">Min – Max</th>
                      <th className="px-4 py-3 whitespace-nowrap">Speed &amp; Refill</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {topServices.map((svc) => {
                      const rate = getServiceDisplayRate(svc);
                      const hasRefill = isServiceRefillEnabled(svc);
                      return (
                        <tr key={svc._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-slate-900 max-w-md">
                            {svc.name}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                            {formatInr(rate.price)}
                            {rate.isFixedPackage ? " / pkg" : ""}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                            {formatNumber(svc.minQuantity)} – {formatNumber(svc.maxQuantity)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {svc.estimatedDelivery}
                            </span>
                            {hasRefill && (
                              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                <RefreshCw className="h-3 w-3" />
                                Refill
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <Link
                              href={`/dashboard/new-order?serviceId=${svc._id}`}
                              className="inline-flex items-center gap-1 rounded-lg gradient-primary px-3 py-1.5 text-xs font-bold text-white"
                            >
                              Order
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* EDITORIAL SEMANTIC GUIDE (H2 -> H3 -> H4) */}
          {guide.sections.map((sec) => (
            <article
              key={sec.h2}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-10 space-y-6"
            >
              <h2 className="text-2xl font-extrabold text-slate-900">
                {sec.h2}
              </h2>
              <div className="space-y-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {sec.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              <div className="grid gap-6 pt-2 md:grid-cols-2">
                {sec.h3Groups.map((grp) => (
                  <div
                    key={grp.h3}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6 space-y-4 min-w-0"
                  >
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {grp.h3}
                    </h3>
                    <div className="space-y-3">
                      {grp.points.map((pt) => (
                        <div key={pt.h4}>
                          <h4 className="text-sm font-bold text-indigo-700">
                            {pt.h4}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                            {pt.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}

          {/* FAQ + INTERNAL LINKS */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-10">
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              Frequently Asked Questions
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {guide.faqs.map((faq) => (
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

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
              <div className="flex flex-wrap gap-2">
                {guide.siblingHubs.map((hub) => (
                  <Link
                    key={hub.href}
                    href={hub.href}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                  >
                    {hub.label}
                  </Link>
                ))}
              </div>
              <Link
                href={`/blog/${guide.relatedBlogSlug}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:underline sm:text-sm"
              >
                {guide.relatedBlogTitle}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
