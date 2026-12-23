import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const disallowed = [
    "/dashboard/",
    "/admin/",
    "/api/",
    "/verify-email",
    "/reset-password",
    "/forgot-password",
  ];

  const allowedPublic = [
    "/",
    "/services",
    "/services/",
    "/instagram-services",
    "/youtube-services",
    "/telegram-services",
    "/facebook-services",
    "/whatsapp-services",
    "/tiktok-services",
    "/reseller-smm-panel",
    "/pricing",
    "/about",
    "/faq",
    "/blog",
    "/blog/",
    "/contact",
    "/llms.txt",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: allowedPublic,
        disallow: disallowed,
      },
      {
        userAgent: "OAI-SearchBot",
        allow: allowedPublic,
        disallow: disallowed,
      },
      {
        userAgent: "PerplexityBot",
        allow: allowedPublic,
        disallow: disallowed,
      },
      {
        userAgent: "Google-Extended",
        allow: allowedPublic,
        disallow: disallowed,
      },
      {
        userAgent: "GPTBot",
        allow: allowedPublic,
        disallow: disallowed,
      },
      {
        userAgent: "ClaudeBot",
        allow: allowedPublic,
        disallow: disallowed,
      },
      {
        userAgent: "Applebot-Extended",
        allow: allowedPublic,
        disallow: disallowed,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
