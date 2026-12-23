import { SupportedPlatform } from "./utils";

export interface PlatformSeoConfig {
  slug: string;
  platform: SupportedPlatform;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  highlights: string[];
  keywords: string[];
  faqs: { question: string; answer: string }[];
}

export const PLATFORM_SEO_LIST: PlatformSeoConfig[] = [
  {
    slug: "instagram",
    platform: "Instagram",
    seoTitle: "Instagram SMM Panel India — Followers, Reels Views & Likes",
    metaDescription:
      "Affordable Instagram SMM Panel in India on AS IndSmm. Compare INR rates per 1,000 for followers, Reels views, likes & refill packages.",
    h1: "Instagram SMM Panel Services in India",
    intro:
      "Compare wholesale INR rates for Instagram followers, Reels views, likes, and post impressions. Every order runs without requiring your Instagram password and clearly states min/max limits, speed, and refill terms.",
    highlights: [
      "Indian & global mix follower options with clear refill windows",
      "Fast-start Instagram Reels views for discovery feed momentum",
      "Transparent INR pricing per 1,000 units with zero currency markup",
    ],
    keywords: [
      "Buy Instagram Followers",
      "Instagram Likes Panel",
      "Instagram Views Panel",
      "Instagram SMM Panel India",
    ],
    faqs: [
      {
        question: "How to buy Instagram followers safely using AS IndSmm?",
        answer:
          "Ensure your Instagram profile is set to Public, choose a refill-protected follower service in our catalog, paste your profile URL (never your password), enter a quantity within min/max limits, and confirm using your INR wallet balance.",
      },
      {
        question: "Do Instagram Reels views and likes require account login?",
        answer:
          "No. You only provide the public Instagram post or Reel URL. We never ask for your Instagram password or OTP.",
      },
      {
        question: "How are Instagram SMM Panel prices calculated in India?",
        answer:
          "Every service shows an INR rate per 1,000 units (or a fixed package price), minimum and maximum quantity, estimated start time, and refill terms before checkout. Indian-mix and global follower tiers are separate services, so compare the refill window and min/max bounds of the exact tier you pick.",
      },
      {
        question: "Should I order followers before or after posting Reels?",
        answer:
          "Post first, then order Reels views or impressions against the published public Reel URL. Order follower growth separately against your public profile URL, and avoid running two overlapping follower orders on the same handle at once.",
      },
    ],
  },
  {
    slug: "youtube",
    platform: "YouTube",
    seoTitle: "YouTube SMM Panel India — Views, Watch Hours & Subscribers",
    metaDescription:
      "Wholesale YouTube SMM Panel services in INR. Compare rates for YouTube high-retention views, 4,000 watch hours & channel subscribers.",
    h1: "YouTube SMM Panel Services in India",
    intro:
      "Review transparent INR pricing for YouTube views, gradual subscriber growth, and long-video watch time packages designed for creators and digital media agencies.",
    highlights: [
      "High-retention video views with clearly marked refill warranties",
      "Natural-paced YouTube subscriber options for brand channels",
      "Dedicated 60+ minute video watch hour packages",
    ],
    keywords: [
      "YouTube Views Panel",
      "YouTube Subscribers Panel",
      "YouTube Watch Hours SMM Panel India",
    ],
    faqs: [
      {
        question: "How does a YouTube Views Panel work?",
        answer:
          "You paste your public YouTube video link, select a high-retention or Shorts view package, enter the quantity, and track start counts and remaining units live from your dashboard.",
      },
      {
        question: "Are YouTube videos required to be public and unrestricted?",
        answer:
          "Yes. Videos must be Public with embedding enabled and without country/age blocks so delivery starts cleanly.",
      },
      {
        question: "What is the difference between YouTube views, Shorts views, and watch hours?",
        answer:
          "Standard views count plays on a video, Shorts views apply to vertical Shorts links, and watch-hour packages require the video length stated in the service description (for example 15+ or 60+ minutes). Match the package type to your link and video length before ordering.",
      },
    ],
  },
  {
    slug: "facebook",
    platform: "Facebook",
    seoTitle: "Facebook SMM Panel India — Followers, Likes & Reels Views",
    metaDescription:
      "Boost Facebook Pages and Reels with transparent INR pricing on AS IndSmm. View min/max limits, delivery windows, and 30-day refill options.",
    h1: "Facebook SMM Panel Services in India",
    intro:
      "Discover structured Facebook page likes, followers, and Reels video view packages priced in Indian Rupees for local businesses, creators, and marketing agencies.",
    highlights: [
      "Combined Facebook Page Likes + Followers with refill tags",
      "Fast Facebook Reels and video views for brand pages",
      "Instant wallet billing via UPI, Google Pay, PhonePe, and Paytm",
    ],
    keywords: [
      "Facebook Followers Panel",
      "Facebook Likes Panel",
      "Facebook SMM Panel India",
    ],
    faqs: [
      {
        question: "What link format is required for Facebook Page Followers?",
        answer:
          "Provide the public URL of your Facebook Page or video/Reel. Private groups or restricted profiles cannot receive automated metrics.",
      },
      {
        question: "How are Facebook SMM Panel prices shown?",
        answer:
          "Each Facebook service lists its INR rate per 1,000 units, minimum and maximum quantity, estimated delivery, and refill indicator before checkout. Page follower and Page like bundles are separate services from Reels and video views, so match the service type to your public Page or video link.",
      },
    ],
  },
  {
    slug: "telegram",
    platform: "Telegram",
    seoTitle: "Telegram SMM Panel India — Members, Post Views & Reactions",
    metaDescription:
      "Wholesale Telegram Members Panel in INR. Compare non-drop channel/group members, automatic post views, and emoji reactions on AS IndSmm.",
    h1: "Telegram SMM Panel Services in India",
    intro:
      "Scale public Telegram channels and communities with transparent per-1,000 INR pricing for non-drop members, post views, and emoji reactions.",
    highlights: [
      "30-day refill-eligible Telegram channel and group members",
      "Fast last-5-posts view and reaction packages",
      "API v2 compatible for automated community agencies",
    ],
    keywords: [
      "Telegram Members Panel",
      "Telegram SMM Panel India",
      "Buy Telegram Channel Members INR",
    ],
    faqs: [
      {
        question: "Can I order members for a private Telegram channel?",
        answer:
          "Public @username or valid invite links are required as noted in each service description. Check the specific service notes before submitting.",
      },
      {
        question: "Should I order Telegram members and post views together?",
        answer:
          "They solve different problems: members build channel size, while post views and reactions make recent posts look active. Many channel owners balance both, and each service shows its own INR rate per 1,000, refill terms, and min/max limits before checkout.",
      },
    ],
  },
  {
    slug: "tiktok",
    platform: "TikTok",
    seoTitle: "TikTok SMM Panel — Views & Followers (INR)",
    metaDescription:
      "Compare wholesale INR rates for global TikTok video views, followers, and engagement metrics for international agency campaigns.",
    h1: "TikTok Growth & Engagement SMM Services",
    intro:
      "Built for international marketing agencies and global creators needing fast TikTok video views and refill-enabled follower services with INR wallet billing.",
    highlights: [
      "High-volume TikTok video views starting at wholesale INR rates",
      "30-day refill-tagged TikTok follower packages",
      "Live status and remaining-count tracking",
    ],
    keywords: ["TikTok SMM Panel", "TikTok Views Panel", "TikTok Followers India"],
    faqs: [
      {
        question: "Can Indian agencies manage global TikTok client campaigns?",
        answer:
          "Yes, agencies operating global client accounts can fund in INR via Indian UPI rails and track TikTok deliveries from one unified dashboard or API.",
      },
      {
        question: "TikTok is banned in India — can I still order TikTok services?",
        answer:
          "These TikTok packages are listed for agencies serving clients outside India. Your target TikTok video or profile link must be public and accessible in the campaign's country; check each service description for region notes before ordering.",
      },
    ],
  },
  {
    slug: "twitter-x",
    platform: "Twitter/X",
    seoTitle: "Twitter / X SMM Panel India — Followers & Views",
    metaDescription:
      "Grow Twitter/X authority with wholesale INR pricing for profile followers, tweet impressions, and bookmarks on AS IndSmm.",
    h1: "Twitter / X SMM Panel Services",
    intro:
      "Transparent wholesale INR packages for Twitter/X profile followers and tweet impressions suited for tech founders, creators, and brand launches.",
    highlights: [
      "HQ profile followers with 30-day refill indicator",
      "Fast tweet impressions and bookmark engagement",
      "No account password required",
    ],
    keywords: ["Twitter X SMM Panel", "Buy X Followers India", "X Post Views Panel"],
    faqs: [
      {
        question: "Does a Twitter/X order require account access?",
        answer:
          "Never. Simply paste the public X profile URL or specific tweet URL.",
      },
      {
        question: "What is the difference between X followers and impressions?",
        answer:
          "Follower services add profiles to your account, while impression services raise views on a specific post. Each lists its INR rate per 1,000, min/max bounds, and refill terms before checkout.",
      },
    ],
  },
  {
    slug: "linkedin",
    platform: "LinkedIn",
    seoTitle: "LinkedIn SMM Panel India — Followers & Reach",
    metaDescription:
      "B2B LinkedIn growth packages priced in INR for company pages and professional profiles on AS IndSmm.",
    h1: "LinkedIn Company & Profile SMM Services",
    intro:
      "Support B2B credibility with gradual LinkedIn company page and profile follower services priced clearly in Indian Rupees.",
    highlights: [
      "Suitable for B2B SaaS brands and agency company pages",
      "30-day refill option clearly marked per service",
      "Direct INR billing without international card FX fees",
    ],
    keywords: ["LinkedIn SMM Panel", "LinkedIn Followers India", "LinkedIn Company Page Followers"],
    faqs: [
      {
        question: "Are LinkedIn company page URLs supported?",
        answer:
          "Yes, copy your public LinkedIn company page or public profile URL directly into the New Order form.",
      },
      {
        question: "Are LinkedIn follower services instant?",
        answer:
          "LinkedIn packages are paced B2B services; each listing shows its estimated delivery window, INR rate per 1,000, and min/max bounds before checkout. Order against a fully public company page URL for the cleanest start.",
      },
    ],
  },
  {
    slug: "snapchat",
    platform: "Snapchat",
    seoTitle: "Snapchat SMM Panel India — Spotlight & Views",
    metaDescription:
      "Boost Snapchat Spotlight views and story reach with transparent INR rates and fast processing on AS IndSmm.",
    h1: "Snapchat Spotlight & Story SMM Services",
    intro:
      "Reach Snapchat Spotlight and public story audiences across India with straightforward per-1,000 INR pricing and live order updates.",
    highlights: [
      "Public Spotlight view & story reach services",
      "Clear min/max order quantities",
      "Instant INR wallet checkout",
    ],
    keywords: ["Snapchat SMM Panel", "Snapchat Spotlight Views India"],
    faqs: [
      {
        question: "Do Snapchat stories need to be public?",
        answer:
          "Yes, your Snapchat profile and Spotlight submission must be set to Public before placing an order.",
      },
      {
        question: "Which link should I paste for Snapchat Spotlight views?",
        answer:
          "Use the public Spotlight or story share link exactly as specified in the selected service description, and keep the profile public until the order completes.",
      },
    ],
  },
  {
    slug: "spotify",
    platform: "Spotify",
    seoTitle: "Spotify SMM Panel India — Streams & Plays",
    metaDescription:
      "Explore Spotify track stream packages in INR with transparent play duration requirements on AS IndSmm.",
    h1: "Spotify Streams & Artist Growth Services",
    intro:
      "Independent artists and labels can order track stream boosts with clear playback requirements and 30-day refill tags.",
    highlights: [
      "Minimum 45-second stream playback packages",
      "Transparent min/max limits and delivery estimates",
      "Supports direct track and artist URLs",
    ],
    keywords: ["Spotify SMM Panel", "Spotify Streams India"],
    faqs: [
      {
        question: "What Spotify links work with these services?",
        answer:
          "Paste the public Spotify track share URL (`open.spotify.com/track/...`) unless the service explicitly specifies an artist or playlist link.",
      },
      {
        question: "Why do Spotify stream services mention playback length?",
        answer:
          "Stream packages are tied to minimum playback requirements stated in the service description, because a stream only counts after the track plays for the required duration. Check the listed requirement and min/max quantities before ordering.",
      },
    ],
  },
  {
    slug: "pinterest",
    platform: "Pinterest",
    seoTitle: "Pinterest SMM Panel India — Saves & Followers",
    metaDescription:
      "Improve pin visibility and referral discovery with Pinterest save and follower services priced in INR on AS IndSmm.",
    h1: "Pinterest Saves & Followers SMM Services",
    intro:
      "Strengthen pin distribution and board engagement with clear INR rates and refill indicators.",
    highlights: [
      "Pin saves, repins, and board follower services",
      "Ideal for ecommerce stores, bloggers, and D2C brands",
      "30-day refill protection where tagged",
    ],
    keywords: ["Pinterest SMM Panel", "Pinterest Saves India"],
    faqs: [
      {
        question: "Can Pinterest saves help product pins get discovered?",
        answer:
          "Pin saves and repins contribute social proof alongside strong keyword titles, high-resolution vertical pin creatives, and niche boards.",
      },
      {
        question: "Which Pinterest URL should I order against?",
        answer:
          "Paste the public Pin URL for save or impression services, or your public profile/board URL for follower services, exactly as the selected service description specifies.",
      },
    ],
  },
  {
    slug: "combo-offer",
    platform: "Combo Offer",
    seoTitle: "Combo Offer SMM Packages India — Views & Likes",
    metaDescription:
      "Save with bundled Combo Offer SMM packages on AS IndSmm. Combine views and likes in a single instant INR checkout.",
    h1: "Combo Offer Social Media Bundles",
    intro:
      "Get combined Instagram Reels Views and Likes bundles in a single discounted order with support for multi-link batch placement.",
    highlights: [
      "Multiple engagement actions in one simple bundle",
      "Multi-link batch ordering supported for creators and resellers",
      "Transparent fixed INR pricing",
    ],
    keywords: ["SMM Combo Offer India", "Views and Likes Bundle"],
    faqs: [
      {
        question: "Can I order a Combo Offer for multiple links at once?",
        answer:
          "Yes. Use the Add Link option on the New Order page to add multiple public Reels or post links and place them all together.",
      },
      {
        question: "Is a combo cheaper than ordering views and likes separately?",
        answer:
          "Combo packages are fixed-price bundles, so compare the bundle price and included quantities against ordering the same views and likes as separate services in the catalog. The cheaper option depends on the quantities you need.",
      },
    ],
  },
  {
    slug: "best-service",
    platform: "Best Service",
    seoTitle: "Best Service SMM Catalog India — All-Platform INR Rates",
    metaDescription:
      "Browse the complete Best Service SMM catalog on AS IndSmm across Instagram, YouTube, Telegram, Facebook, TikTok, and X with INR rates per 1,000 and min/max limits.",
    h1: "Best Service SMM Catalog — All-Platform INR Rates",
    intro:
      "Browse thousands of multi-platform SMM services organized under Best Service with automatic hourly updates, transparent INR pricing, and instant order tracking.",
    highlights: [
      "Full A-to-Z multi-platform catalog kept synced automatically",
      "Transparent per-1,000 INR rates and clear min/max bounds",
      "Supports refill and cancel indicators per service",
    ],
    keywords: ["Best Service SMM Catalog", "All Platform SMM Rates India", "Wholesale SMM Services"],
    faqs: [
      {
        question: "How often are Best Service catalog prices and statuses updated?",
        answer:
          "Prices, service limits, and active availability refresh automatically every 60 minutes.",
      },
    ],
  },
  {
    slug: "instagram-comment",
    platform: "Instagram Comment",
    seoTitle: "Instagram Comments Panel India — Random & Custom",
    metaDescription:
      "Order random or custom Instagram comments in INR for reels and posts on AS IndSmm. Type your own custom comment lines and track live progress.",
    h1: "Instagram Random & Custom Comments Services",
    intro:
      "Boost authentic post engagement with random or fully custom Instagram comments. Choose random comments for instant interaction or write your exact comment lines using our Add Comment builder.",
    highlights: [
      "Random comments & full custom comment text ordering",
      "Original-style profiles with ultra-fast start times",
      "Clean per-1,000 INR wallet billing with no login required",
    ],
    keywords: [
      "Instagram Comments Panel",
      "Buy Custom Instagram Comments India",
      "Instagram Random Comments",
    ],
    faqs: [
      {
        question: "How do Instagram Custom Comments work?",
        answer:
          "Select Instagram Custom Comments, paste your public post or Reel link, and type each desired comment using the Add Comment option. Order quantity automatically equals the total number of comment lines submitted.",
      },
      {
        question: "What is the difference between random and custom comments?",
        answer:
          "Random comment services deliver generated comment text, while custom comment services post the exact lines you provide through the Add Comment builder. Keep custom text factual and compliant with Instagram's policies for your account.",
      },
    ],
  },
  {
    slug: "other",
    platform: "Other",
    seoTitle: "WhatsApp Channels & Other SMM Panel India",
    metaDescription:
      "Grow WhatsApp Channels, Threads, Discord communities, and emerging social channels using wholesale INR SMM services.",
    h1: "WhatsApp Channels & Multi-Platform Services",
    intro:
      "Beyond major social networks, explore WhatsApp Channel followers and emerging creator channels managed from one unified SMM panel in India.",
    highlights: [
      "WhatsApp Channel follower growth for Indian creators & broadcasts",
      "Refill and cancel options clearly displayed per service",
      "Full Reseller API v2 access included",
    ],
    keywords: ["WhatsApp Channel SMM Panel", "WhatsApp Channel Followers", "Bulk SMM Services"],
    faqs: [
      {
        question: "How do WhatsApp Channel follower orders work?",
        answer:
          "Paste your public WhatsApp Channel invite link, enter the quantity within service bounds, and monitor progress in Order History.",
      },
      {
        question: "Which platforms are grouped under Other?",
        answer:
          "Services that do not belong to a dedicated platform category — including WhatsApp Channels, Threads, and Discord communities where listed — appear here. Each listing states its exact platform, link format, INR rate, and refill terms.",
      },
    ],
  },
];

export function getPlatformSeoBySlug(slug: string): PlatformSeoConfig | undefined {
  return PLATFORM_SEO_LIST.find((p) => p.slug === slug.toLowerCase());
}

export function getSlugForPlatform(platform: string): string {
  const found = PLATFORM_SEO_LIST.find(
    (p) => p.platform.toLowerCase() === platform.toLowerCase()
  );
  return found?.slug || "other";
}
