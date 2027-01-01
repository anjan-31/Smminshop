import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { ToastProvider } from "@/components/ToastProvider";
import { CurrencyProvider } from "@/components/CurrencyProvider";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { LiveRecentOrders } from "@/components/LiveRecentOrders";
import { WhatsAppFloatButton } from "@/components/WhatsAppFloatButton";
import { TrafficTracker } from "@/components/TrafficTracker";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { JsonLd } from "@/components/JsonLd";
import { getConfiguredGtmId } from "@/lib/analytics";
import {
  BRAND_NAME,
  HOMEPAGE_SEO_DESCRIPTION,
  HOMEPAGE_SEO_TITLE,
  organizationJsonLd,
  SITE_URL,
  websiteJsonLd,
} from "@/lib/seo";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const googleVerify =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() ||
  "NNKJy1xDein5fxb52r2wvlzjJHvFF_t-7RbHntws1i0";
const bingVerify = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOMEPAGE_SEO_TITLE,
    template: `%s | ${BRAND_NAME}`,
  },
  description: HOMEPAGE_SEO_DESCRIPTION,
  applicationName: BRAND_NAME,
  category: "Social Media Marketing",
  other: {
    "google-adsense-account": "ca-pub-9653363475199270",
  },
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: BRAND_NAME,
    title: HOMEPAGE_SEO_TITLE,
    description: HOMEPAGE_SEO_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: HOMEPAGE_SEO_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: HOMEPAGE_SEO_TITLE,
    description: HOMEPAGE_SEO_DESCRIPTION,
    site: "@indsmm",
    creator: "@indsmm",
    images: [`${SITE_URL}/opengraph-image`],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" }],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    other: [
      {
        rel: "manifest",
        url: "/site.webmanifest",
      },
    ],
  },
  ...(googleVerify || bingVerify
    ? {
        verification: {
          ...(googleVerify ? { google: googleVerify } : {}),
          ...(bingVerify ? { other: { "msvalidate.01": bingVerify } } : {}),
        },
      }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gtmId = getConfiguredGtmId();
  return (
    <html
      lang="en-IN"
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full bg-[#100D1C] text-[#F8FAFC] font-sans selection:bg-[#8B5CF6]/35 selection:text-[#F8FAFC]">
        {gtmId && (
          <>
            <Script
              id="gtm-tag-src"
              src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`}
              strategy="lazyOnload"
            />
            <Script id="gtm-gtag-init" strategy="lazyOnload">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = gtag;
                var stored = null;
                try { stored = window.localStorage.getItem('indsmm_analytics_consent'); } catch (e) {}
                gtag('consent', 'default', {
                  'ad_storage': stored === 'denied' ? 'denied' : 'granted',
                  'ad_user_data': stored === 'denied' ? 'denied' : 'granted',
                  'ad_personalization': stored === 'denied' ? 'denied' : 'granted',
                  'analytics_storage': stored === 'denied' ? 'denied' : 'granted'
                });
                gtag('js', new Date());
              `}
            </Script>
          </>
        )}
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        <CurrencyProvider>
          <ToastProvider>{children}</ToastProvider>
        </CurrencyProvider>
        <Script
          id="adsbygoogle"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9653363475199270"
          async
          crossOrigin="anonymous"
          strategy="lazyOnload"
        />
        <WhatsAppFloatButton />
        <LiveRecentOrders />
        <AnalyticsScripts />
        <TrafficTracker />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
