# AS IndSmm — Search Console, Analytics, Keyword Strategy & Off-Page SEO Guide

## 1. Keyword Cluster Map (Zero Cannibalization)

| Target Route | Primary Keyword Focus | Secondary / Long-Tail Keywords |
| --- | --- | --- |
| `/` | `SMM Panel India`, `Best SMM Panel` | `Indian SMM Panel`, `Social Media Marketing Panel`, `Reseller SMM Panel` |
| `/services` | `Wholesale SMM Panel`, `Bulk SMM Services` | `Cheapest SMM Panel`, `SMM Panel Price List INR` |
| `/services/instagram` | `Buy Instagram Followers` | `Instagram Likes Panel`, `Instagram Views Panel`, `Instagram SMM Panel India` |
| `/services/youtube` | `YouTube Views Panel` | `YouTube Subscribers Panel`, `YouTube Watch Hours SMM Panel India` |
| `/services/telegram` | `Telegram Members Panel` | `Telegram Channel Members INR`, `Telegram Post Views India` |
| `/services/facebook` | `Facebook Followers Panel` | `Facebook Likes Panel`, `Facebook Reels Views India` |
| `/services/tiktok` | `TikTok SMM Panel` | `TikTok Views Panel`, `Wholesale TikTok Services` |
| `/pricing` | `Cheapest SMM Panel India` | `Affordable SMM Panel India`, `Pay-as-you-go SMM INR` |
| `/faq` | `What is an SMM Panel` | `How does an SMM Panel work`, `Best SMM Panel in India` |
| `/blog` & `/blog/*` | Informational & How-To Queries | `How to Choose a Reliable SMM Panel`, `SMM Panel Reseller Business Guide`, `Instagram Marketing Guide` |

---

## 2. Google Search Console & Sitemap Submission

1. Go to [Google Search Console](https://search.google.com/search-console) and add `https://indsmm.shop` (Domain or URL Prefix property).
2. Choose **HTML tag** verification (or DNS TXT verification on your domain registrar).
3. If using HTML tag verification, copy only the `content="..."` value into Vercel Environment Variables as:
   ```env
   NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=your_verification_token_here
   ```
   and redeploy (`vercel --prod`). [src/app/layout.tsx](src/app/layout.tsx) renders the verification `<meta name="google-site-verification" ... />` tag automatically.
4. Once verified, open **Indexing → Sitemaps** and submit:
   - `https://indsmm.shop/sitemap.xml`
5. Run **URL Inspection → Test Live URL** on `/`, `/services`, `/services/instagram`, `/blog`, and `/faq` to confirm indexing status (`200 OK`, canonical match, valid JSON-LD).

---

## 3. Bing Webmaster Tools Setup

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters) — you can import your verified Search Console property directly or use HTML Meta Tag verification.
2. Add your Bing verification token to Vercel Environment Variables as:
   ```env
   NEXT_PUBLIC_BING_SITE_VERIFICATION=your_bing_token_here
   ```
   [src/app/layout.tsx](src/app/layout.tsx) automatically renders `<meta name="msvalidate.01" ... />`.
3. Submit `https://indsmm.shop/sitemap.xml` in Bing Webmaster Tools to cover **Bing Search**, **Microsoft Copilot**, and **ChatGPT Search** discovery.

---

## 4. Google Analytics 4 (GA4) & Google Tag Manager (GTM)

Add your real property IDs to `.env.local` and Vercel Environment Variables:
```env
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX
NEXT_PUBLIC_META_PIXEL_ID=123456789012345
NEXT_PUBLIC_SOCIAL_FACEBOOK=https://facebook.com/yourpage
NEXT_PUBLIC_SOCIAL_INSTAGRAM=https://instagram.com/yourhandle
NEXT_PUBLIC_SOCIAL_YOUTUBE=https://youtube.com/@yourchannel
NEXT_PUBLIC_SOCIAL_TWITTER=https://x.com/yourhandle
NEXT_PUBLIC_SOCIAL_LINKEDIN=https://linkedin.com/company/yourbrand
```
[`src/components/AnalyticsScripts.tsx`](src/components/AnalyticsScripts.tsx) injects GA4, GTM, Meta Pixel, and Consent Mode v2 with `strategy="afterInteractive"` so Core Web Vitals (LCP/INP) stay unaffected.

### Recommended Key Events (Wired in Codebase)
- `sign_up` / `CompleteRegistration` on mobile OTP registration ([`src/app/register/page.tsx`](src/app/register/page.tsx)).
- `login` on successful authentication ([`src/app/login/page.tsx`](src/app/login/page.tsx)).
- `begin_checkout` / `InitiateCheckout` and `purchase` / `Purchase` on Razorpay UPI checkout & server verification ([`src/app/dashboard/add-funds/page.tsx`](src/app/dashboard/add-funds/page.tsx)).
- `order_placed` on dashboard order placement ([`src/app/dashboard/new-order/page.tsx`](src/app/dashboard/new-order/page.tsx)).

---

## 5. Legitimate Off-Page Backlink & Authority Playbook

### High-Value White-Hat Tactics:
- **Resource & Benchmark Link Bait:** Publish annual India SMM INR rate-per-1K benchmarks, Reels retention studies, and developer Reseller API v2 SDKs on `/blog` and GitHub so agencies reference `https://indsmm.shop/reseller-smm-panel`.
- **SaaS & Software Directories:** Submit accurate factual product profiles on Product Hunt, SaaSHub, AlternativeTo, Crunchbase, G2, and Indie Hackers describing `AS IndSmm` cleanly as an Indian SMM & API automation platform.
- **Digital Marketing & Creator Guest Editorial Contributions:** Contribute authentic how-to guides on Indian creator blogs, marketing newsletters, and agency communities with author bylines matching `Anjan Kumar Singh`.
- **Social Brand Entity Profiles (`sameAs`):** Populate the `NEXT_PUBLIC_SOCIAL_*` env vars above once verified brand profiles exist so [`SocialLinks`](src/components/SocialLinks.tsx) and `Organization.sameAs` schema unify brand authority across search engines.
- **Broken Link Monitoring:** Periodically audit internal and outbound links in `/sitemap.xml` and `/blog/*` to keep HTTP 404/broken external links at zero.

### Never Do:
- Paid link farms, PBNs, automated comment/forum spam, cloaking, fake testimonials, or city-doorway pages.

---

## 6. Email Authentication DNS Security (Verified Live Audit on `indsmm.shop`)

Live DNS query inspected on `indsmm.shop` (`2026-12-13`):
- **Existing `TXT` on root (`@`):** `"google-site-verification=ueDAKKkJIeP9jDcPEWt_mXaqNH2E4IlwXPPSlF_6zxc"` *(Keep untouched!)*
- **`_dmarc.indsmm.shop`:** `ENOTFOUND` *(Missing)*
- **`mail._domainkey.indsmm.shop` / `resend._domainkey.indsmm.shop`:** `ENOTFOUND` *(Missing)*
- **`MX` on `indsmm.shop`:** `ENODATA`

### Recommended DNS Additions (Do NOT Overwrite the Google Verification TXT Record)
1. **Add SPF TXT Record** (create a *new* TXT record on `@`, keeping the existing Google verification TXT intact):
   - If using **Brevo SMTP** (`smtp-relay.brevo.com`): add `v=spf1 include:spf.brevo.com ~all`
   - If using **both Brevo + Resend**: `v=spf1 include:spf.brevo.com include:_spf.resend.com ~all`
2. **Enable DKIM in Your Mail Provider Dashboard:**
   - **Brevo:** Go to *Senders, Domains & Dedicated IPs -> Domains -> Authenticate `indsmm.shop`* and publish Brevo's exact generated `TXT` / `CNAME` (`mail._domainkey`, `brevo1._domainkey`, `brevo2._domainkey`) records in your DNS registrar.
   - **Resend:** Go to *Resend -> Domains -> Add `indsmm.shop`* and add Resend's exact `resend._domainkey` TXT + bounce MX/SPF TXT records, then update `RESEND_FROM` / `SMTP_FROM` to `@indsmm.shop`.
3. **Add DMARC TXT Record** (once SPF & DKIM verify green):
   - **Host / Name:** `_dmarc`
   - **Value (initial monitor mode):** `v=DMARC1; p=none; rua=mailto:dmarc@indsmm.shop; fo=1; adkim=r; aspf=r`
   - Upgrade `p=none` → `p=quarantine` → `p=reject` after confirming clean DMARC alignment reports.
