import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Calendar, Clock, User } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { BLOG_POSTS, getBlogPostBySlug } from "@/lib/blogData";
import { blogPostingJsonLd, buildMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    return buildMetadata({
      title: "Article Not Found",
      description: "The requested blog article was not found.",
      path: `/blog/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: post.seoTitle,
    description: post.description,
    path: `/blog/${post.slug}`,
    keywords: post.keywords,
    type: "article",
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    authors: [post.authorName],
  });
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const relatedPosts = [
    ...BLOG_POSTS.filter(
      (p) => p.slug !== post.slug && p.category === post.category
    ),
    ...BLOG_POSTS.filter(
      (p) => p.slug !== post.slug && p.category !== post.category
    ),
  ].slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={blogPostingJsonLd({
          title: post.title,
          description: post.description,
          slug: post.slug,
          authorName: post.authorName,
          publishedAt: post.publishedAt,
          updatedAt: post.updatedAt,
          keywords: post.keywords,
        })}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { name: "Blog", path: "/blog" },
              { name: post.category, path: `/blog/${post.slug}` },
            ]}
          />

          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-11">
            <header>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                {post.category}
              </span>
              <h1 className="mt-4 text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold tracking-tight text-slate-900 sm:text-4xl leading-tight">
                {post.title}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                {post.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 border-y border-slate-100 py-3.5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                  <User className="h-4 w-4 text-indigo-600" />
                  {post.authorName} · {post.authorRole}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  Published {post.publishedAt} (Updated {post.updatedAt})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {post.readTime}
                </span>
              </div>
            </header>

            <div className="mt-8 space-y-8">
              {post.sections.map((sec) => (
                <section key={sec.heading}>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {sec.heading}
                  </h2>
                  <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700 sm:text-base">
                    {sec.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700">
                      {sec.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <aside className="mt-10 rounded-2xl gradient-primary p-5 sm:p-6 text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold">
                  Compare Live INR Wholesale Rates
                </h2>
                <p className="mt-1 text-xs text-white sm:text-sm">
                  View active services, refill windows, and minimum quantities in
                  our catalog.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href={`/services/${post.relatedServiceSlug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700"
                >
                  View Related Services
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white"
                >
                  Create Free Account
                </Link>
              </div>
            </aside>
          </article>

          <section className="mt-10">
            <h2 className="text-lg font-extrabold text-slate-900">
              More Growth Guides
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {relatedPosts.map((rp) => (
                <Link
                  key={rp.slug}
                  href={`/blog/${rp.slug}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300"
                >
                  <div className="text-[11px] font-bold text-indigo-600">
                    {rp.category}
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-slate-900">
                    {rp.title}
                  </div>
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
