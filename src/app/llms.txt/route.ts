import { NextResponse } from "next/server";
import { BLOG_POSTS } from "@/lib/blogData";
import { PLATFORM_SEO_LIST } from "@/lib/platformsSeo";
import { SITE_URL } from "@/lib/seo";

export function GET() {
  const lines = [
    `# SMMin`,
    ``,
    `> SMMin is an online social media marketing panel in India providing self-serve services for Instagram, YouTube, Telegram, Facebook, WhatsApp, TikTok, and other platforms with transparent INR pricing and UPI payment support.`,
    ``,
    `SMMin bills in INR with live multi-currency display, does not require social media account passwords (only public profile, post, or channel URLs), and supports automated order management through a REST API v2 for resellers.`,
    ``,
    `## About SMMin`,
    ``,
    `- [Home](${SITE_URL}/): Overview of SMMin, supported platforms, and live service catalog preview.`,
    `- [About Us](${SITE_URL}/about): Background and overview of the SMMin platform.`,
    `- [Services Catalog](${SITE_URL}/services): Browse active social media services, min/max limits, delivery estimates, and refill availability.`,
    `- [Pricing](${SITE_URL}/pricing): Transparent pay-as-you-go INR pricing overview with no monthly subscription.`,
    ``,
    `## Instagram Services`,
    ``,
    `- [Instagram Services](${SITE_URL}/instagram-services): Information and available categories for Instagram followers, likes, and views.`,
    ``,
    `## YouTube Services`,
    ``,
    `- [YouTube Services](${SITE_URL}/youtube-services): Information and available categories for YouTube views, subscribers, and watch hours.`,
    ``,
    `## Facebook Services`,
    ``,
    `- [Facebook Services](${SITE_URL}/facebook-services): Information and available categories for Facebook page followers, likes, and video views.`,
    ``,
    `## Telegram Services`,
    ``,
    `- [Telegram Services](${SITE_URL}/telegram-services): Information and available categories for Telegram channel members and post views.`,
    ``,
    `## Other Platform Directories`,
    ``,
    `- [WhatsApp Services](${SITE_URL}/whatsapp-services): WhatsApp channel service categories and details.`,
    `- [TikTok Services](${SITE_URL}/tiktok-services): TikTok growth service categories and details.`,
    ...PLATFORM_SEO_LIST.map(
      (p) =>
        `- [${p.platform} Services Directory](${SITE_URL}/services/${p.slug}): Live rate directory for ${p.platform} services.`
    ),
    ``,
    `## API Documentation`,
    ``,
    `- [Reseller SMM Panel and API](${SITE_URL}/reseller-smm-panel): Details on integrating automated order placement, balance checks, status tracking, and refills via API v2.`,
    ``,
    `## Customer Support`,
    ``,
    `- [Contact](${SITE_URL}/contact): Support contact options for order assistance and account inquiries.`,
    `- [Frequently Asked Questions](${SITE_URL}/faq): Answers to common questions about ordering, UPI payments, refills, and account safety.`,
    ``,
    `## Guides and Resources`,
    ``,
    `- [Blog](${SITE_URL}/blog): Articles and practical guides on social media marketing and panel usage.`,
    ...BLOG_POSTS.map(
      (b) => `- [${b.title}](${SITE_URL}/blog/${b.slug}): ${b.description}`
    ),
    ``,
    `## Policies`,
    ``,
    `- [Privacy Policy](${SITE_URL}/privacy-policy): How SMMin collects, uses, and protects user information.`,
    `- [Terms and Conditions](${SITE_URL}/terms): Terms governing the use of SMMin services.`,
    `- [Refund Policy](${SITE_URL}/refund-policy): Conditions for wallet refunds and cancelled or partial orders.`,
    `- [Service Delivery Policy](${SITE_URL}/service-delivery-policy): Delivery windows, refill eligibility, and order processing rules.`,
    `- [Disclaimer](${SITE_URL}/disclaimer): Platform affiliation disclaimer and general service notices.`,
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
