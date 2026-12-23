import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, faqJsonLd, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "SMM Panel FAQ — UPI, Orders & API v2",
  description:
    "Direct answers on SMM panels in India: how an SMM panel works, safe Instagram followers, YouTube views, Telegram members, UPI deposits & API v2.",
  path: "/faq",
  keywords: [
    "What is an SMM Panel",
    "How does an SMM Panel work",
    "SMM Panel with UPI",
    "SMM Panel API India",
  ],
});

const AEO_FAQS = [
  {
    question: "What is an SMM Panel?",
    answer:
      "An SMM (Social Media Marketing) Panel is an automated web platform where creators, marketers, and agencies purchase social media engagement services—such as followers, views, likes, and channel members—using public profile or post links without sharing login passwords.",
  },
  {
    question: "How does an SMM Panel work?",
    answer:
      "You create a free account, add balance to your wallet using UPI or Razorpay, choose a service from the catalog, paste your public social URL, and enter a quantity. The panel deducts the calculated INR price, submits the job automatically, and displays live status and start counts.",
  },
  {
    question: "What makes IND SMM a strong choice for Best SMM Panel in India?",
    answer:
      "IND SMM is built specifically for Indian billing in INR, supports UPI, Google Pay, PhonePe, Paytm, and QR Code deposits verified via Razorpay webhooks, lists clear refill warranties before ordering, and provides full Reseller API v2 endpoints.",
  },
  {
    question: "How do I find the cheapest SMM Panel in India without sacrificing reliability?",
    answer:
      "Compare per-1,000 INR pricing alongside refill warranty badges, minimum/maximum order bounds, and transparent refund terms. Economy views start at a few rupees per 1,000, while refill-backed Indian engagement tiers clearly display warranty length.",
  },
  {
    question: "How to buy Instagram followers safely?",
    answer:
      "Never give your Instagram password to any website. Set your Instagram account to Public, select a refill-protected follower service in our Instagram SMM catalog, paste your public profile URL, and stay within the listed minimum and maximum limits.",
  },
  {
    question: "What is included in your Instagram Likes Panel?",
    answer:
      "Our Instagram Likes Panel lets you boost post and Reel likes—as well as bundled likes plus impressions—by pasting the public post link and choosing your desired quantity.",
  },
  {
    question: "How does the YouTube Views Panel work?",
    answer:
      "Select a high-retention or watch-hour YouTube package, ensure your video is public and unrestricted, paste the watch URL, and track start counts and remaining delivery inside Order History.",
  },
  {
    question: "How does the Telegram Members Panel work?",
    answer:
      "Paste your public Telegram channel or group link, select non-drop 30-day refill members or recent-post views, and launch delivery directly from your INR wallet.",
  },
  {
    question: "Do you provide a Facebook Followers Panel?",
    answer:
      "Yes. Our Facebook catalog covers Page Likes + Followers (with 30-day refill tags) as well as Facebook Reels and video views priced in INR.",
  },
  {
    question: "What Social Media Marketing Services are supported overall?",
    answer:
      "We cover 11+ categories: Instagram, YouTube, Facebook, Telegram, TikTok, Twitter/X, LinkedIn, Snapchat, Spotify, Pinterest, and WhatsApp Channels/Other platforms.",
  },
];

export default function FaqPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={[
          webPageJsonLd({
            title: "SMM Panel FAQ India",
            description: "Frequently asked questions about SMM panels in India.",
            path: "/faq",
          }),
          faqJsonLd(AEO_FAQS),
        ]}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ name: "FAQ", path: "/faq" }]} />

          <header className="max-w-3xl">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900 sm:text-4xl">
              SMM Panel India — Frequently Asked Questions
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Clear, direct answers on how automated social media marketing
              services, INR UPI deposits, refill warranties, and Reseller API v2
              work on IND SMM.
            </p>
          </header>

          <section className="mt-8 space-y-4">
            {AEO_FAQS.map((faq) => (
              <article
                key={faq.question}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs"
              >
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                  {faq.question}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {faq.answer}
                </p>
              </article>
            ))}
          </section>

          <div className="mt-10 rounded-3xl gradient-primary p-5 sm:p-8 text-white flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold">
                Ready to explore live INR rates?
              </h2>
              <p className="mt-1 text-sm text-white">
                Inspect all 11 social networks or open a support ticket anytime.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-indigo-700"
              >
                Browse Services
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-bold text-white"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
