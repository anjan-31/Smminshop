import { SupportedPlatform } from "./utils";

export interface LandingGuideSection {
  h2: string;
  body: string[];
  h3Groups: {
    h3: string;
    points: { h4: string; detail: string }[];
  }[];
}

export interface ServiceLandingGuide {
  slug: string;
  platform: SupportedPlatform;
  catalogSlug: string;
  filterPattern?: RegExp;
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
  badge: string;
  h1: string;
  heroSummary: string;
  sections: LandingGuideSection[];
  faqs: { question: string; answer: string }[];
  relatedBlogSlug: string;
  relatedBlogTitle: string;
  siblingHubs: { href: string; label: string }[];
}

export const SERVICE_LANDING_GUIDES: Record<string, ServiceLandingGuide> = {
  "instagram-services": {
    slug: "instagram-services",
    platform: "Instagram",
    catalogSlug: "instagram",
    seoTitle: "Instagram Marketing Services India — INR Growth Guide",
    metaDescription:
      "Affordable Instagram SMM Panel services in India with wholesale INR rates for followers, Reels views & likes. Instant UPI wallet billing, no password needed.",
    keywords: [
      "Instagram SMM Panel",
      "Buy Instagram Followers India",
      "Instagram Likes Provider",
      "Instagram Followers Panel",
      "Affordable SMM Services",
    ],
    badge: "Instagram Growth Guide & INR Catalog",
    h1: "Instagram Services India — Followers, Reels Views & Likes",
    heroSummary:
      "AS IndSmm gives Indian creators, D2C brands, and digital agencies direct INR access to Instagram followers, high-speed Reels views, post likes, comments, and story views—funded via UPI without ever sharing your Instagram login password.",
    sections: [
      {
        h2: "Why Creators & Indian Agencies Use Structured Instagram SMM Services",
        body: [
          "Organic reach on Instagram in India depends heavily on early engagement velocity—especially during the first two hours after publishing a Reel or carousel. New storefronts and creators often combine strong content hooks with measured baseline engagement so visiting users see active credibility.",
          "With IND SMM PANEL, every Instagram package displays live INR pricing per 1,000 units, explicit minimum and maximum order sizes, refill indicators, and start time expectations before you confirm wallet deduction.",
        ],
        h3Groups: [
          {
            h3: "Core Instagram Categories Available in INR",
            points: [
              {
                h4: "Instagram Followers (Refill-Protected & Old-Account Tiers)",
                detail:
                  "Choose refill-eligible follower tiers matched to creator profiles or D2C storefronts without surrendering password access.",
              },
              {
                h4: "Instagram Reels Views & Impressions",
                detail:
                  "Fast-start video views calibrated to complement organic creator hooks and regional audio campaigns.",
              },
              {
                h4: "Instagram Post Likes, Saves & Verified Comments",
                detail:
                  "Balanced post-level signals ordered cleanly from public post share URLs.",
              },
            ],
          },
          {
            h3: "Safe Ordering Checklist for Instagram Profiles",
            points: [
              {
                h4: "Keep Account Visibility Public Before Submitting",
                detail:
                  "Private profiles cannot receive followers or post metrics; keep accounts public until Order History shows Completed.",
              },
              {
                h4: "Avoid Duplicate Overlapping Orders on the Same URL",
                detail:
                  "Wait for an active follower campaign to finish before queuing a second follower order on the identical handle.",
              },
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "How do I buy Instagram followers in India safely on IND SMM PANEL?",
        answer:
          "Switch your Instagram account to Public, select an Instagram follower service in our INR catalog, paste your profile URL (never your password), confirm quantity within min/max limits, and pay via your UPI-funded wallet.",
      },
      {
        question: "What happens if Instagram follower counts drop within the refill window?",
        answer:
          "Services marked with Refill include one-click refill requests inside Order History during the warranty period. Cancelled or partial orders trigger automatic INR refunds back to your wallet.",
      },
      {
        question: "Are Instagram Reels views and likes delivered together?",
        answer:
          "You can order Reels views and post likes separately or select combined impressions/likes packages directly inside the Instagram catalog.",
      },
    ],
    relatedBlogSlug: "instagram-marketing-guide-india",
    relatedBlogTitle: "Read the 2026 Instagram Marketing Guide for India",
    siblingHubs: [
      { href: "/youtube-services", label: "YouTube Services India" },
      { href: "/facebook-services", label: "Facebook Services India" },
      { href: "/reseller-smm-panel", label: "Reseller SMM API v2" },
    ],
  },
  "youtube-services": {
    slug: "youtube-services",
    platform: "YouTube",
    catalogSlug: "youtube",
    seoTitle: "YouTube Marketing Services India — Views & Watch Hours Guide",
    metaDescription:
      "YouTube SMM Panel India offering high-retention video views, Shorts views, watch hours & channel subscribers at wholesale INR rates with UPI checkout.",
    keywords: [
      "YouTube SMM Panel",
      "YouTube Views Provider",
      "YouTube Marketing India",
      "Wholesale SMM Panel",
    ],
    badge: "YouTube Video Growth Hub",
    h1: "YouTube Services India — Views, Watch Hours & Subscribers",
    heroSummary:
      "Scale YouTube long-form videos, 4,000 watch-hour campaigns, and YouTube Shorts with transparent wholesale INR billing. Order directly using public video or channel URLs with zero Google password sharing.",
    sections: [
      {
        h2: "Structuring YouTube Views, Watch Time & Channel Growth in India",
        body: [
          "Indian educators, gaming channels, tech reviewers, and music labels rely on predictable pacing when launching new uploads. Pairing high-contrast thumbnails and strong opening hooks with steady external traffic helps channels build initial proof cleanly.",
          "Our YouTube catalog automatically syncs updated rates and bounds directly from upstream providers so creators see exact INR costs and delivery notes before confirming.",
        ],
        h3Groups: [
          {
            h3: "Popular YouTube Service Lines",
            points: [
              {
                h4: "YouTube AdWord & High-Retention Views",
                detail:
                  "Configurable daily velocity for full-length uploads, product demos, and music releases.",
              },
              {
                h4: "4,000 Watch-Hour Eligibility Campaigns",
                detail:
                  "Dedicated watch-time packages for public videos meeting specified video-length rules.",
              },
              {
                h4: "YouTube Shorts Views & Likes",
                detail:
                  "Lightweight INR boost packages engineered for vertical 15–60 second YouTube Shorts.",
              },
            ],
          },
          {
            h3: "Pre-Order Technical Requirements",
            points: [
              {
                h4: "Unrestricted Public Visibility & Embedding Enabled",
                detail:
                  "Ensure videos have no country/age restrictions and allow embedding before submitting.",
              },
              {
                h4: "Match Video Length Requirements on Watch-Time Services",
                detail:
                  "Carefully read min video duration instructions (e.g., 15+ mins or 60+ mins) shown in each service description.",
              },
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Do YouTube views or subscriber orders require my Google login?",
        answer:
          "Never. Only paste your public YouTube video link or channel link. AS IndSmm never requests Google passwords or studio permissions.",
      },
      {
        question: "How fast do YouTube watch-hour or AdWords view orders start?",
        answer:
          "Start times vary by package (typically 0–6 hours) and are displayed alongside min/max bounds on every service card.",
      },
    ],
    relatedBlogSlug: "youtube-growth-strategies",
    relatedBlogTitle: "YouTube Growth Strategies: Retention & Watch Hours",
    siblingHubs: [
      { href: "/instagram-services", label: "Instagram Services India" },
      { href: "/telegram-services", label: "Telegram Services India" },
      { href: "/pricing", label: "Wholesale INR Pricing" },
    ],
  },
  "telegram-services": {
    slug: "telegram-services",
    platform: "Telegram",
    catalogSlug: "telegram",
    seoTitle: "Telegram Marketing Services India — Channel Growth Guide",
    metaDescription:
      "Telegram SMM Panel India for channel members, group subscribers, automated post views & emoji reactions in INR. Instant UPI deposits and API v2 support.",
    keywords: [
      "Telegram SMM Panel",
      "Telegram Marketing Services India",
      "Telegram Channel Growth",
    ],
    badge: "Telegram Channel & Community Hub",
    h1: "Telegram Services India — Channel Members, Views & Reactions",
    heroSummary:
      "Built for Indian coaching brands, deal aggregators, SaaS updates, and community channels. Order public Telegram channel members, post views, and emoji reactions from one wholesale INR wallet.",
    sections: [
      {
        h2: "Growing Active Optics on Public Telegram Channels & Groups",
        body: [
          "In India, Telegram serves as a high-trust direct broadcast channel where audiences inspect member counts and recent post view ratios before tapping Join. Balanced member and view ordering preserves healthy channel engagement proportions.",
          "With IND SMM PANEL, every Telegram order tracks start count and remaining units transparently while syncing updated wholesale INR packages every hour.",
        ],
        h3Groups: [
          {
            h3: "Core Telegram Growth Services",
            points: [
              {
                h4: "Public Channel & Supergroup Members",
                detail:
                  "Fast-start global and targeted Telegram members ordered using public t.me handles.",
              },
              {
                h4: "Post Views & Auto-Views Packages",
                detail:
                  "Consistent per-post view distribution across your latest announcements and deals.",
              },
              {
                h4: "Telegram Emoji Reactions & Poll Votes",
                detail:
                  "Custom positive or mixed reactions calibrated for broadcast post credibility.",
              },
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Can I order Telegram members without making the channel public?",
        answer:
          "Public @username links (`https://t.me/channelname`) work across most packages; private invite links are only accepted where explicitly noted in the service title or description.",
      },
      {
        question: "Can Telegram community agencies connect via Reseller API?",
        answer:
          "Yes. Use POST /api/v2 with `action=services` and `action=add` to automate Telegram orders in INR.",
      },
    ],
    relatedBlogSlug: "telegram-marketing-guide",
    relatedBlogTitle: "Read the Telegram Channel Marketing Guide for India",
    siblingHubs: [
      { href: "/whatsapp-services", label: "WhatsApp Channel Services" },
      { href: "/instagram-services", label: "Instagram Services India" },
      { href: "/reseller-smm-panel", label: "Reseller API v2" },
    ],
  },
  "facebook-services": {
    slug: "facebook-services",
    platform: "Facebook",
    catalogSlug: "facebook",
    seoTitle: "Facebook Marketing Services India — Page Growth Guide",
    metaDescription:
      "Affordable Facebook SMM Panel India services in INR: page followers, post likes, Reels video views & live stream views with instant UPI wallet checkout.",
    keywords: [
      "Facebook Marketing Services India",
      "Facebook Page Growth Services",
      "Affordable SMM Services",
      "Social Media Marketing Panel",
    ],
    badge: "Facebook Page & Reels Growth Hub",
    h1: "Facebook Services India — Page Followers, Likes & Reels Views",
    heroSummary:
      "Empower Indian local businesses, regional publishers, and Meta ad agencies with credible Facebook Page followers, post likes, and Facebook Reels video views priced transparently in INR.",
    sections: [
      {
        h2: "Why Indian SMBs Pair Ad Campaigns With Facebook Social Proof",
        body: [
          "Prospects discovering an Indian retail brand, coaching center, or local dealership through Facebook Lead Ads frequently check the Page's follower count and recent post reactions before messaging on WhatsApp.",
          "IND SMM PANEL provides structured Page follower + like bundles, Reels view boosts, and profile follower tiers payable instantly via UPI, GPay, PhonePe, or Paytm.",
        ],
        h3Groups: [
          {
            h3: "Available Facebook Marketing Categories",
            points: [
              {
                h4: "Facebook Page Followers & Classic Page Likes",
                detail:
                  "Build trusted storefront optics using public Page URLs with optional refill coverage.",
              },
              {
                h4: "Facebook Reels & Video Views",
                detail:
                  "Accelerate initial video plays across regional Reels, tutorials, and product promos.",
              },
              {
                h4: "Facebook Post Reactions & Comment Packages",
                detail:
                  "Complement seasonal offers and ad creatives with positive reaction signals.",
              },
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Do I need Admin role access on Facebook for follower orders?",
        answer:
          "No. You never grant Page Admin access or share Facebook credentials—only provide your public Page or video URL.",
      },
      {
        question: "What link settings are needed for Facebook post or Reels orders?",
        answer:
          "The target Facebook post, Reel, or Page must have Public audience privacy without country/age gating.",
      },
    ],
    relatedBlogSlug: "social-media-marketing-for-businesses",
    relatedBlogTitle: "Read Social Media Marketing for Indian Businesses",
    siblingHubs: [
      { href: "/instagram-services", label: "Instagram Services India" },
      { href: "/youtube-services", label: "YouTube Services India" },
      { href: "/whatsapp-services", label: "WhatsApp Channel Services" },
    ],
  },
  "whatsapp-services": {
    slug: "whatsapp-services",
    platform: "Other",
    catalogSlug: "other",
    filterPattern: /whatsapp/i,
    seoTitle: "WhatsApp Channel Marketing India — Followers & Votes Guide",
    metaDescription:
      "WhatsApp Channel SMM Panel India: buy WhatsApp Channel followers, post emoji reactions & poll votes in wholesale INR with instant UPI checkout.",
    keywords: [
      "WhatsApp Channel Marketing India",
      "WhatsApp Channel Followers",
      "Wholesale SMM Panel",
      "Cheap SMM Panel",
    ],
    badge: "WhatsApp Channel Broadcast Growth",
    h1: "WhatsApp Channel Services — Members, Reactions & Poll Votes",
    heroSummary:
      "WhatsApp Channels are one of India's fastest-growing direct broadcast mediums for creators, newsrooms, and ecommerce brands. Launch follower growth, post reactions, and poll votes cleanly in INR.",
    sections: [
      {
        h2: "Scaling Credibility on Official WhatsApp Broadcast Channels",
        body: [
          "Indian news portals, creator clubs, and local stores rely on WhatsApp Channels to share instant deals and updates without inbox fatigue. Channels showcasing strong subscriber counts and responsive emoji reactions attract higher organic link clicks.",
          "With IND SMM PANEL, every WhatsApp Channel package displays min/max quantities, geographic mix (India & Global), and live per-1,000 INR pricing upfront.",
        ],
        h3Groups: [
          {
            h3: "Supported WhatsApp Channel Service Types",
            points: [
              {
                h4: "WhatsApp Channel Followers (Indian & Global Mix)",
                detail:
                  "Fast-start channel subscribers delivered directly via your official whatsapp.com/channel/ invite URL.",
              },
              {
                h4: "Channel Post Emoji Reactions",
                detail:
                  "Add authentic-looking single-emoji or mixed emoji reactions to broadcast announcements.",
              },
              {
                h4: "WhatsApp Channel Poll Votes",
                detail:
                  "Select target option choices cleanly for community polls inside your public channel.",
              },
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Where do I find my WhatsApp Channel link for ordering?",
        answer:
          "Open your WhatsApp Channel info screen, tap 'Channel link' / Copy link (starting with `https://whatsapp.com/channel/...`), and paste it into New Order.",
      },
      {
        question: "Can Indian targeted WhatsApp Channel followers be ordered?",
        answer:
          "Yes—filter our catalog by 'India' inside the WhatsApp section to select region-specific packages where active.",
      },
    ],
    relatedBlogSlug: "telegram-marketing-guide",
    relatedBlogTitle: "Compare Broadcast Growth: Telegram & WhatsApp Channels",
    siblingHubs: [
      { href: "/telegram-services", label: "Telegram Services India" },
      { href: "/facebook-services", label: "Facebook Services India" },
      { href: "/services/other", label: "Full Multi-Platform Table" },
    ],
  },
  "tiktok-services": {
    slug: "tiktok-services",
    platform: "TikTok",
    catalogSlug: "tiktok",
    seoTitle: "TikTok Marketing Services — Global Growth Guide for Indian Agencies",
    metaDescription:
      "TikTok SMM Panel for international agencies in India: global TikTok video views, followers, likes & shares billed transparently in INR via UPI.",
    keywords: [
      "Wholesale SMM Panel",
      "TikTok Marketing Services",
      "Cheap SMM Panel",
      "Social Media Marketing Panel",
    ],
    badge: "Global TikTok Agency Catalog",
    h1: "TikTok Services — Global Views, Followers & Likes in INR",
    heroSummary:
      "Manage international TikTok client campaigns seamlessly from India without international credit cards or USD FX spreads. Fund your wallet in INR via UPI and deploy TikTok views, followers, likes, and shares.",
    sections: [
      {
        h2: "Global TikTok Campaign Automation With Indian INR Billing",
        body: [
          "Digital marketing agencies in India serving creators and DTC brands in the US, UK, UAE, and Southeast Asia often lose 3%–5% on USD payment conversions. AS IndSmm settles all international TikTok packages directly in INR.",
          "Connect child panels via POST /api/v2 or order directly from your dashboard with transparent min/max bounds and real-time order synchronization.",
        ],
        h3Groups: [
          {
            h3: "Available TikTok Packages",
            points: [
              {
                h4: "Ultra-Fast TikTok Video Views & Shares",
                detail:
                  "Jumpstart global short-form clips with scalable minimum orders and low INR rates.",
              },
              {
                h4: "TikTok Followers & Post Likes",
                detail:
                  "Establish baseline profile trust across creator, gaming, and global brand handles.",
              },
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Why use an Indian INR SMM Panel for global TikTok clients?",
        answer:
          "You fund using domestic UPI, Google Pay, PhonePe, or Paytm without foreign currency fees while delivering global TikTok views, likes, and followers cleanly.",
      },
    ],
    relatedBlogSlug: "smm-panel-reseller-business-guide",
    relatedBlogTitle: "Learn How Agencies Scale International Reselling",
    siblingHubs: [
      { href: "/instagram-services", label: "Instagram Services India" },
      { href: "/youtube-services", label: "YouTube Services India" },
      { href: "/reseller-smm-panel", label: "Reseller SMM Panel" },
    ],
  },
};
