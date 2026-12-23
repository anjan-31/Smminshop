import { NextResponse } from "next/server";
import { BLOG_POSTS } from "@/lib/blogData";
import { PLATFORM_SEO_LIST } from "@/lib/platformsSeo";
import { BRAND_NAME, SITE_URL } from "@/lib/seo";

export function GET() {
  const lines = [
    `# ${BRAND_NAME}`,
    ``,
    `> ${BRAND_NAME} (smmin.shop) — India's Growth Partner. An affordable, modern SMM panel in India for creators, brands, and resellers offering Instagram, YouTube, Telegram, Facebook, TikTok, Twitter/X, LinkedIn, and Spotify services starting at ₹0.12 with instant UPI payments and Reseller API v2.`,
    ``,
    `## Key Facts`,
    `- Primary Market: India (INR billing with live multi-currency display: INR, USD, EUR, GBP, AED)`,
    `- Starting Rate: From ₹0.12 on select starter packages`,
    `- New User Offer: ₹10 free for new users (₹5 Instagram follow + ₹5 YouTube subscribe verification rewards)`,
    `- Payment Methods: UPI, Google Pay, PhonePe, Paytm, QR Code via Razorpay server-side verification`,
    `- Password Safety: Social media passwords are never requested; only public profile/post URLs are used`,
    `- Reseller API: POST ${SITE_URL}/api/v2 (actions: balance, services, add, status, refill, refill_status, cancel)`,
    `- Affiliation Disclaimer: Independent SMM platform; not officially affiliated with Instagram, Meta, YouTube, Google, Telegram, TikTok, X, LinkedIn, Snapchat, Spotify, or Pinterest.`,
    ``,
    `## Core Pages`,
    `- Home: ${SITE_URL}/`,
    `- Full Services Catalog: ${SITE_URL}/services`,
    `- Wholesale INR Pricing: ${SITE_URL}/pricing`,
    `- Frequently Asked Questions: ${SITE_URL}/faq`,
    `- About Us: ${SITE_URL}/about`,
    `- Contact & Support: ${SITE_URL}/contact`,
    ``,
    `## Platform Service Hubs & Live Directories`,
    `- Instagram Services Guide: ${SITE_URL}/instagram-services`,
    `- YouTube Services Guide: ${SITE_URL}/youtube-services`,
    `- Telegram Services Guide: ${SITE_URL}/telegram-services`,
    `- Facebook Services Guide: ${SITE_URL}/facebook-services`,
    `- WhatsApp Channel Services Guide: ${SITE_URL}/whatsapp-services`,
    `- TikTok Services Guide: ${SITE_URL}/tiktok-services`,
    `- Reseller SMM Panel API v2: ${SITE_URL}/reseller-smm-panel`,
    ...PLATFORM_SEO_LIST.map(
      (p) => `- ${p.platform} Rate Directory: ${SITE_URL}/services/${p.slug}`
    ),
    ``,
    `## Editorial Guides & Blog`,
    ...BLOG_POSTS.map(
      (b) => `- ${b.title}: ${SITE_URL}/blog/${b.slug}`
    ),
    ``,
    `## Policies`,
    `- Privacy Policy: ${SITE_URL}/privacy-policy`,
    `- Terms & Conditions: ${SITE_URL}/terms`,
    `- Refund & Wallet Policy: ${SITE_URL}/refund-policy`,
    `- Service Delivery Policy: ${SITE_URL}/service-delivery-policy`,
    `- Disclaimer: ${SITE_URL}/disclaimer`,
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
