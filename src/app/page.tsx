import { isDatabaseConfigured, connectDB } from "@/lib/db";
import { getHomepageCatalogSnapshot, PublicServiceDTO } from "@/lib/catalog";
import { getGlobalSettings } from "@/lib/settings";
import { Announcement } from "@/models";
import { WhatIsNewPopup } from "@/components/WhatIsNewPopup";
import { BLOG_POSTS } from "@/lib/blogData";
import {
  BRAND_NAME,
  buildMetadata,
  faqJsonLd,
  HOMEPAGE_SEO_DESCRIPTION,
  HOMEPAGE_SEO_TITLE,
  howToJsonLd,
  localBusinessJsonLd,
  webPageJsonLd,
} from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { LandingPageClient } from "@/components/LandingPageClient";

// Cache rendered homepage at the CDN edge for 5 minutes for ultra-low TTFB
export const revalidate = 300;

export const metadata = buildMetadata({
  title: HOMEPAGE_SEO_TITLE,
  absoluteTitle: true,
  description: HOMEPAGE_SEO_DESCRIPTION,
  path: "/",
  keywords: [
    "SM-MIN",
    "SMMin",
    "www.smmin.shop",
    "smmin.shop",
    "Cheapest SMM Panel",
    "Cheap SMM Panel India",
    "Instagram Followers Buy",
    "Instagram Likes Buy",
    "Instagram Views Buy",
    "YouTube Subscribers Buy",
    "YouTube Views Buy",
    "Telegram Members",
    "Social Media Services",
    "Affordable SMM Services",
  ],
});

export const HOMEPAGE_FAQS = [
  {
    q: "What is an SMM Panel and how does it work?",
    a: "An SMM (Social Media Marketing) Panel is an automated self-serve platform where creators, businesses, and digital agencies order social engagement services—such as followers, video views, likes, and channel members—using public URLs without sharing account passwords.",
  },
  {
    q: "Why choose SMMIN as your main IG Services Provider & SMM Panel in India?",
    a: "SMMIN is built for both retail buyers and resellers in India: we bill directly in INR (no USD conversion markup), list genuine profile quality and refill-protected Instagram & social tiers starting from ₹0.12 on select packages, accept Razorpay-verified UPI/GPay/PhonePe/Paytm deposits, and provide Reseller API v2 automation.",
  },
  {
    q: "Is SMMIN an SMM Panel with UPI?",
    a: "Yes. You top up your INR wallet with UPI, Google Pay, PhonePe, Paytm, or a merchant QR code through Razorpay. Funds are credited only after server-side signature and webhook verification, and the wallet balance is then spent per order—there is no monthly subscription.",
  },
  {
    q: "How much does an SMM Panel in India cost, and how do new users get ₹10 free?",
    a: "Costs are pay-as-you-go with starter packages starting from ₹1 and live INR rates per 1,000 shown before checkout. Plus, new users can claim 10rs free for new user via verified onboarding rewards (₹5 Instagram follow + ₹5 YouTube subscribe) directly inside the dashboard.",
  },
  {
    q: "How to buy Instagram followers and Reels views safely?",
    a: "Keep your Instagram profile public, select a refill-protected follower or Reels views service from our Instagram SMM catalog, paste your public profile or Reel link (never your password), enter the quantity within min/max limits, and submit from your wallet.",
  },
  {
    q: "Which Indian payment methods are supported for adding funds?",
    a: "We accept UPI, Google Pay, PhonePe, Paytm, and QR Code payments processed securely through Razorpay. Funds credit automatically after server-side signature and webhook verification.",
  },
  {
    q: "Do you offer YouTube Views, Telegram Members, and Facebook Followers Panels?",
    a: "Yes. We maintain dedicated wholesale INR service categories for YouTube high-retention views & subscribers, Telegram channel/group members & post views, Facebook page likes & followers, and 8+ additional platforms.",
  },
  {
    q: "What happens if an order drops or gets cancelled?",
    a: "Services tagged with Refill allow one-click refill requests from Order History during the warranty window. If an order is cancelled or partially fulfilled, unspent wallet balance is refunded back automatically.",
  },
  {
    q: "Can agencies and resellers automate bulk SMM services via API?",
    a: "Yes. Generate an API key inside Dashboard -> Reseller API to integrate POST /api/v2 for balance checks, live service lists, order placement, multi-order status tracking, and refill automation.",
  },
  {
    q: "Are there any monthly subscriptions or hidden platform fees?",
    a: "No monthly fees. Registration with mobile OTP or Google login is free, and you pay strictly per order from your INR wallet balance.",
  },
];

export default async function HomePage() {
  let siteName = BRAND_NAME;
  let tagline =
    "Genuine Profile Quality IG & Social Services Starting ₹1 — Retail & Reseller";
  let announcementBanner =
    "10rs free for new user (₹5 IG Follow + ₹5 YT Subscribe) • Starting ₹1 Main IG Provider • Instant UPI";
  let igBonusInr = 5;
  let ytBonusInr = 5;

  let snapshot = { totalCount: 0, minRate: null as number | null, featuredServices: [] as PublicServiceDTO[] };
  const announcements: Array<{
    _id: string;
    title: string;
    message: string;
    link: string;
    isActive: boolean;
    showFrom: string;
    showUntil: string | null;
    createdAt: string;
  }> = [];

  if (isDatabaseConfigured()) {
    try {
      await connectDB();
      const [settings, catSnapshot] = await Promise.all([
        getGlobalSettings(),
        getHomepageCatalogSnapshot(),
      ]);
      siteName = settings.siteName || siteName;
      tagline = settings.tagline || tagline;
      announcementBanner = settings.announcementBanner || announcementBanner;
      igBonusInr =
        settings.instagramFollowRewardEnabled !== false
          ? Math.max(0, Number(settings.instagramFollowRewardInr ?? 5))
          : 0;
      ytBonusInr =
        settings.youtubeSubscribeRewardEnabled !== false
          ? Math.max(0, Number(settings.youtubeSubscribeRewardInr ?? 5))
          : 0;
      snapshot = catSnapshot;

      const now = new Date();
      const rawAnnouncements = await Announcement.find({
        isActive: true,
        showFrom: { $lte: now },
        $or: [{ showUntil: null }, { showUntil: { $gte: now } }],
      })
        .sort({ showFrom: -1, createdAt: -1 })
        .limit(10)
        .lean();

      for (const a of rawAnnouncements) {
        announcements.push({
          _id: a._id.toString(),
          title: a.title,
          message: a.message,
          link: a.link || "",
          isActive: a.isActive,
          showFrom: a.showFrom instanceof Date ? a.showFrom.toISOString() : String(a.showFrom),
          showUntil:
            a.showUntil instanceof Date
              ? a.showUntil.toISOString()
              : a.showUntil
              ? String(a.showUntil)
              : null,
          createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : String(a.createdAt),
        });
      }
    } catch {
      // keep defaults
    }
  }

  const displayServices = snapshot.featuredServices;

  const pageSchema = webPageJsonLd({
    title: HOMEPAGE_SEO_TITLE,
    description: HOMEPAGE_SEO_DESCRIPTION,
    path: "/",
  });

  const howToSchema = howToJsonLd({
    name: "How to Place an Order on SMMIN Panel",
    description:
      "Four simple steps to add funds via Indian UPI and launch an automated SMM order without sharing social passwords.",
    steps: [
      {
        name: "Create a Free Account",
        text: "Register using mobile OTP verification or Continue with Google.",
      },
      {
        name: "Add Funds via UPI",
        text: "Deposit INR via UPI, Google Pay, PhonePe, Paytm, or QR Code through Razorpay.",
      },
      {
        name: "Choose a Service & Paste Public Link",
        text: "Pick a platform service, enter your public URL and quantity, and confirm.",
      },
      {
        name: "Track Status & Refill Live",
        text: "Monitor start count, remaining quantity, and eligible refills from Order History.",
      },
    ],
  });

  const faqSchema = faqJsonLd(
    HOMEPAGE_FAQS.map((f) => ({ question: f.q, answer: f.a }))
  );

  return (
    <>
      <JsonLd data={[pageSchema, howToSchema, faqSchema, localBusinessJsonLd()]} />
      <LandingPageClient
        siteName={siteName}
        tagline={tagline}
        announcementBanner={announcementBanner}
        initialServices={displayServices}
        catalogCount={snapshot.totalCount}
        minRate={snapshot.minRate}
        igBonusInr={igBonusInr}
        ytBonusInr={ytBonusInr}
        faqs={HOMEPAGE_FAQS}
        featuredPosts={BLOG_POSTS.slice(0, 3).map((p) => ({
          slug: p.slug,
          title: p.title,
          description: p.description,
          readTime: p.readTime,
        }))}
      />
      {announcements.length > 0 && <WhatIsNewPopup announcements={announcements} />}
    </>
  );
}
