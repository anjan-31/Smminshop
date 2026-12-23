import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, SITE_NAME, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Disclaimer & Platform Independence",
  description:
    "Independent SMM SaaS disclaimer for AS IndSmm: not officially affiliated with Instagram, Meta, YouTube, Google, Telegram, or X.",
  path: "/disclaimer",
});

export default function DisclaimerPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={webPageJsonLd({
          title: "Disclaimer",
          description: "Platform independence and service limitations disclaimer.",
          path: "/disclaimer",
        })}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ name: "Disclaimer", path: "/disclaimer" }]} />
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900">
              Platform Disclaimer
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Last updated: December 2026
            </p>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  1. No Official Social Network Affiliation
                </h2>
                <p className="mt-1">
                  {SITE_NAME} is an independent social media marketing software
                  platform. We are not affiliated with, endorsed by, sponsored
                  by, or officially partnered with Instagram, Meta, Facebook,
                  YouTube, Google, Telegram, TikTok, Twitter/X, LinkedIn,
                  Snapchat, Spotify, or Pinterest. All trademarks belong to
                  their respective owners.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  2. Organic Results &amp; Platform Policies
                </h2>
                <p className="mt-1">
                  Social media platforms continually update their algorithms and
                  policies. While we display estimated delivery times and
                  refill warranties where supported, {SITE_NAME} does not
                  guarantee monetization approvals, algorithmic virality, or
                  permanent immunity from platform cleanups.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  3. Responsible Use
                </h2>
                <p className="mt-1">
                  Users are solely responsible for ensuring submitted URLs and
                  campaigns comply with applicable Indian laws and relevant
                  network guidelines. Questions? Reach us via{" "}
                  <Link href="/contact" className="text-indigo-600 underline">
                    Contact Support
                  </Link>
                  .
                </p>
              </section>
            </div>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">4. User Responsibility</h2>
                <p className="mt-1">
                  Users are responsible for ensuring submitted URLs and campaigns comply with applicable Indian laws and relevant social network guidelines. We do not encourage misuse of platform features or violation of third-party terms.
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
