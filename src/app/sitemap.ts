import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/lib/blogData";
import { PLATFORM_SEO_LIST } from "@/lib/platformsSeo";
import { SITE_URL } from "@/lib/seo";

// lastmod is a fixed value per route: these pages only change on real content
// edits (git history dates). Rebuilt on each request but never reports "now",
// which would falsely signal every URL changed daily.
export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/services`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_URL}/instagram-services`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.92 },
    { url: `${SITE_URL}/youtube-services`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.92 },
    { url: `${SITE_URL}/telegram-services`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/facebook-services`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/whatsapp-services`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.88 },
    { url: `${SITE_URL}/tiktok-services`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/reseller-smm-panel`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/about`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/faq`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/blog`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/contact`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/privacy-policy`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/refund-policy`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/service-delivery-policy`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "yearly", priority: 0.45 },
    { url: `${SITE_URL}/disclaimer`, lastModified: new Date("2026-12-15T00:00:00.000Z"), changeFrequency: "yearly", priority: 0.4 },
  ];

  const platformRoutes: MetadataRoute.Sitemap = PLATFORM_SEO_LIST.map((p) => ({
    url: `${SITE_URL}/services/${p.slug}`,
    lastModified: new Date("2026-12-15T00:00:00.000Z"),
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const blogRoutes: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly",
    priority: 0.78,
  }));

  return [...staticRoutes, ...platformRoutes, ...blogRoutes];
}
