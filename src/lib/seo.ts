import type { Metadata } from "next";

const rawEnvSiteUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "";
const isLocalhostUrl =
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(rawEnvSiteUrl);

export const SITE_URL = (
  !rawEnvSiteUrl || (process.env.NODE_ENV === "production" && isLocalhostUrl)
    ? "https://www.smmin.shop"
    : rawEnvSiteUrl
).replace(/\/+$/, "");

export const BRAND_NAME = "SM-MIN";

export const SITE_NAME =
  process.env.NEXT_PUBLIC_SITE_NAME?.trim() || BRAND_NAME;

export const HOMEPAGE_SEO_TITLE =
  "SMMIN – India's #1 Cheap SMM Panel | Lowest Price Guaranteed";

export const HOMEPAGE_SEO_DESCRIPTION =
  "Buy cheap Instagram followers, likes, views & YouTube subscribers at affordable INR prices with instant UPI & easy ordering. Start growing with SMMIN!";

export const SOCIAL_PROFILES = [
  process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK?.trim(),
  process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM?.trim(),
  process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE?.trim(),
  process.env.NEXT_PUBLIC_SOCIAL_TWITTER?.trim(),
  process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN?.trim(),
].filter((url): url is string => Boolean(url && url.startsWith("http")));

export function absoluteUrl(path = "/"): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
}

export interface BuildMetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
  absoluteTitle?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
}

export function buildMetadata(opts: BuildMetadataOptions): Metadata {
  const canonical = absoluteUrl(opts.path);
  const ogImage = absoluteUrl("/opengraph-image");

  return {
    title: opts.absoluteTitle ? { absolute: opts.title } : opts.title,
    description: opts.description,
    ...(opts.keywords && opts.keywords.length > 0
      ? { keywords: opts.keywords }
      : {}),
    alternates: {
      canonical,
    },
    robots: opts.noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-snippet": -1,
            "max-image-preview": "large",
            "max-video-preview": -1,
          },
        },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url: canonical,
      siteName: BRAND_NAME,
      locale: "en_IN",
      type: opts.type || "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `SMM Panel India — ${BRAND_NAME}`,
        },
      ],
      ...(opts.type === "article"
        ? {
            publishedTime: opts.publishedTime,
            modifiedTime: opts.modifiedTime || opts.publishedTime,
            authors: opts.authors,
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [ogImage],
    },
  };
}

export function organizationJsonLd() {
  const alternateNames = Array.from(
    new Set(
      [
        SITE_NAME,
        "SM-MIN",
        "SMMin",
        "SMMIN",
        "smmin",
        "SM-MIN Panel",
        "SMMin Panel",
        "www.smmin.shop",
        "smmin.shop",
        "smmin.vercel.app",
        "IND SMM PANEL",
        "IndSmm",
        "AS IndSmm",
        "ind smm",
        "indsmm",
        "indsmm.shop",
      ].filter((n) => Boolean(n) && n !== BRAND_NAME)
    )
  );
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: BRAND_NAME,
    alternateName: alternateNames,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/logo.png"),
      width: 320,
      height: 320,
    },
    description:
      "SMM Panel India by IND SMM (indsmm.shop): Official main Instagram & social services provider starting ₹1 with genuine profile quality, 10rs free for new user rewards, Razorpay UPI deposits, and Reseller API v2.",
    ...(SOCIAL_PROFILES.length > 0 ? { sameAs: SOCIAL_PROFILES } : {}),
    areaServed: {
      "@type": "Country",
      name: "India",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        telephone: "+91-94046-74152",
        email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "indsmmshop@gmail.com",
        availableLanguage: ["English", "Hindi"],
        areaServed: "IN",
      },
    ],
  };
}

export function localBusinessJsonLd() {
  const alternateNames = Array.from(
    new Set(
      [
        SITE_NAME,
        "SM-MIN",
        "SMMin",
        "SMMIN",
        "smmin",
        "SM-MIN Panel",
        "SMMin Panel",
        "www.smmin.shop",
        "smmin.shop",
        "smmin.vercel.app",
        "IND SMM PANEL",
        "IndSmm",
        "AS IndSmm",
        "ind smm",
        "indsmm",
        "indsmm.shop",
      ].filter((n) => Boolean(n) && n !== BRAND_NAME)
    )
  );
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}/#localbusiness`,
    name: BRAND_NAME,
    alternateName: alternateNames,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/logo.png"),
      width: 320,
      height: 320,
    },
    image: absoluteUrl("/logo.png"),
    description:
      "SMM Panel India by IND SMM (indsmm.shop): Official main Instagram & social services provider starting ₹1 with genuine profile quality, 10rs free for new user rewards, Razorpay UPI deposits, and Reseller API v2.",
    telephone: "+919404674152",
    email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "indsmmshop@gmail.com",
    address: {
      "@type": "PostalAddress",
      addressCountry: "IN",
    },
    areaServed: {
      "@type": "Country",
      name: "India",
    },
    ...(SOCIAL_PROFILES.length > 0 ? { sameAs: SOCIAL_PROFILES } : {}),
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        telephone: "+91-94046-74152",
        email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "indsmmshop@gmail.com",
        availableLanguage: ["English", "Hindi"],
        areaServed: "IN",
      },
    ],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "00:00",
        closes: "23:59",
      },
    ],
    priceRange: "₹1–₹9999",
  };
}

export function websiteJsonLd() {
  const alternateNames = Array.from(
    new Set(
      [
        SITE_NAME,
        "SM-MIN",
        "SMMin",
        "SMMIN",
        "smmin",
        "SM-MIN Panel",
        "SMMin Panel",
        "www.smmin.shop",
        "smmin.shop",
        "smmin.vercel.app",
        "IND SMM PANEL",
        "IndSmm",
        "AS IndSmm",
        "ind smm",
        "indsmm",
        "indsmm.shop",
      ].filter((n) => Boolean(n) && n !== BRAND_NAME)
    )
  );
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: BRAND_NAME,
    alternateName: alternateNames,
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en-IN",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/services?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function webPageJsonLd(params: {
  title: string;
  description: string;
  path: string;
}) {
  const url = absoluteUrl(params.path);
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: params.title,
    description: params.description,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    inLanguage: "en-IN",
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function howToJsonLd(params: {
  name: string;
  description: string;
  steps: { name: string; text: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: params.name,
    description: params.description,
    step: params.steps.map((s, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

export function serviceCatalogJsonLd(params: {
  name: string;
  description: string;
  path: string;
  serviceType: string;
  offers?: { name: string; pricePer1000: number }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: params.name,
    description: params.description,
    serviceType: params.serviceType,
    url: absoluteUrl(params.path),
    provider: { "@id": `${SITE_URL}/#organization` },
    areaServed: {
      "@type": "Country",
      name: "India",
    },
    ...(params.offers && params.offers.length > 0
      ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: `${params.name} Rate Card`,
            itemListElement: params.offers.slice(0, 10).map((offer) => ({
              "@type": "Offer",
              name: offer.name,
              price: offer.pricePer1000.toFixed(2),
              priceCurrency: "INR",
              availability: "https://schema.org/InStock",
            })),
          },
        }
      : {}),
  };
}

export function blogPostingJsonLd(params: {
  title: string;
  description: string;
  slug: string;
  authorName: string;
  publishedAt: string;
  updatedAt: string;
  keywords: string[];
}) {
  const url = absoluteUrl(`/blog/${params.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    headline: params.title,
    description: params.description,
    image: [absoluteUrl("/opengraph-image")],
    author: {
      "@type": "Person",
      name: params.authorName,
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    datePublished: params.publishedAt,
    dateModified: params.updatedAt,
    keywords: params.keywords.join(", "),
    inLanguage: "en-IN",
  };
}
