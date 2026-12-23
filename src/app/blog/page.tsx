import Link from "next/link";
import { ArrowRight, Calendar, User } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { BLOG_POSTS } from "@/lib/blogData";
import { buildMetadata, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "SMM Panel Blog & Growth Guides",
  description:
    "Practical guides on choosing an SMM panel in India, Instagram Reels growth, YouTube retention, Telegram channels, and building an API reseller business.",
  path: "/blog",
  keywords: [
    "SMM Panel Blog India",
    "Instagram Marketing Guide",
    "YouTube Growth Strategies",
    "SMM Panel Reseller Business Guide",
  ],
});

export default function BlogIndexPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={webPageJsonLd({
          title: "IND SMM Growth Blog",
          description:
            "Guides for Indian creators, agencies, and SMM resellers.",
          path: "/blog",
        })}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ name: "Blog", path: "/blog" }]} />

          <header className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Editorial Knowledge Hub
            </span>
            <h1 className="mt-2 text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900 sm:text-4xl">
              SMM &amp; Creator Growth Guides for India
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              In-depth playbooks on evaluating SMM panels safely, optimizing
              Instagram &amp; YouTube engagement, scaling Telegram communities,
              and launching an automated reseller business.
            </p>
          </header>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {BLOG_POSTS.map((post) => (
              <article
                key={post.slug}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs transition hover:border-indigo-200 hover:shadow-md min-w-0"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 font-bold text-indigo-700">
                      {post.category}
                    </span>
                    <span className="text-slate-400 font-medium">
                      {post.readTime}
                    </span>
                  </div>

                  <h2 className="mt-4 text-xl font-extrabold text-slate-900 leading-snug">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="hover:text-indigo-600"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {post.description}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5 shrink-0" />
                      {post.authorName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      {post.updatedAt}
                    </span>
                  </div>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline shrink-0"
                  >
                    Read article
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
