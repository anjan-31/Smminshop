import { NextResponse } from "next/server";
import { BLOG_POSTS } from "@/lib/blogData";
import { PLATFORM_SEO_LIST } from "@/lib/platformsSeo";
import { BRAND_NAME, SITE_URL } from "@/lib/seo";

export function GET() {
  const lines = [
    `# ${BRAND_NAME}`,
    ``,
    `> ${BRAND_NAME} (${SITE_URL}) — India's Growth Partner. An affordable, modern SMM panel in India for creators, brands, and resellers offering Instagram, YouTube, Facebook, Telegram, TikTok, Twitter/X, LinkedIn, and Spotify services starting at ₹0.12 with instant UPI payments and Reseller API v2.`,
    ``,
    `## Key Facts`,
    `- Primary Market: India (INR billing with live multi-currency display across 130+ world currencies)`,
    `- Starting Rate: From ₹0.12 on select starter packages`,
    `- New User Offer: ₹10 free reward opportunity (₹5 Instagram follow + ₹5 YouTube subscribe — redeemable after placing 1 order)`,
    `- Payment Methods: UPI, Google Pay, PhonePe, Paytm, QR Code via Razorpay server-side verification`,
    `- Password Safety: Social media passwords are never requested; only public profile/post URLs are used`,
    `- Reseller API: POST ${SITE_URL}/api/v2 (actions: balance, services, add, status, refill, refill_status, cancel)`,
    `- Affiliation Disclaimer: Independent SMM platform; not officially affiliated with Instagram, Meta, YouTube, Google, Telegram, TikTok, X, LinkedIn, Snapchat, Spotify, or Pinterest.`,
    ``,
    `## Core Pages`,
    `- Home: ${SITE_URL}/`,
    `- Full Services Catalog: ${SITE_URL}/services`,
    `- Wholesale INR Pricing: ${SITE_URL}/pricing`,
    `- Customer Dashboard: ${SITE_URL}/dashboard`,
    `- New Order & Auto Order Scheduler: ${SITE_URL}/dashboard/new-order`,
    `- Order History & Refills: ${SITE_URL}/dashboard/orders`,
    `- Reseller API v2 Documentation: ${SITE_URL}/dashboard/api`,
    `- Frequently Asked Questions: ${SITE_URL}/faq`,
    `- About Us: ${SITE_URL}/about`,
    `- Contact & Support: ${SITE_URL}/contact`,
    ``,
    `## Pricing & Ordering`,
    `- Pay-as-you-go INR wallet billing with zero monthly subscriptions.`,
    `- Browse live rates per 1,000 units at ${SITE_URL}/services and ${SITE_URL}/pricing.`,
    `- Supports Standard Orders, Combo Offers, Smart Auto-Combo, and scheduled recurring Auto Orders (every 30 min to 24 hr).`,
    `- Eligible services display Refill protection; one-click refill requests are available inside Order History.`,
    ``,
    `## Platform Service Hubs & Live Directories`,
    `- Instagram Services (Followers, Reels Views, Likes): ${SITE_URL}/instagram-services`,
    `- YouTube Services (Views, Subscribers, Watch Hours): ${SITE_URL}/youtube-services`,
    `- Telegram Services (Channel Members, Post Views): ${SITE_URL}/telegram-services`,
    `- Facebook Services (Page Followers, Likes, Views): ${SITE_URL}/facebook-services`,
    `- WhatsApp Channel Services: ${SITE_URL}/whatsapp-services`,
    `- TikTok Growth Services: ${SITE_URL}/tiktok-services`,
    `- Reseller SMM Panel & API v2: ${SITE_URL}/reseller-smm-panel`,
    ...PLATFORM_SEO_LIST.map(
      (p) => `- ${p.platform} Rate Directory: ${SITE_URL}/services/${p.slug}`
    ),
    ``,
    `## Editorial Guides & Blog`,
    ...BLOG_POSTS.map((b) => `- ${b.title}: ${SITE_URL}/blog/${b.slug}`),
    ``,
    `## Frequently Asked Questions`,
    `- Do you ask for social media passwords? No — only public URLs are required.`,
    `- Which payment methods are accepted? UPI, Google Pay, PhonePe, Paytm, and QR via Razorpay.`,
    `- How does refill work? Orders on refill-protected services show a Refill button once Completed or Partial.`,
    `- Can resellers automate orders? Yes, via POST ${SITE_URL}/api/v2.`,
    `- Full FAQ: ${SITE_URL}/faq`,
    ``,
    `## Contact & Support`,
    `- Support Page: ${SITE_URL}/contact`,
    `- Support Tickets (logged-in users): ${SITE_URL}/dashboard/tickets`,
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
