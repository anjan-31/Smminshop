# IndSmm Panel — Production SMM SaaS Platform

A complete, full-stack Social Media Marketing (SMM) SaaS platform built for Indian creators, digital marketing agencies, and API resellers — inspired by `smm-panel.in` with a modern SaaS UI, MongoDB Atlas persistence, Razorpay UPI/QR payments, Reseller API v2, external provider integration, and a full Admin Console.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend:** Next.js Route Handlers (Node.js runtime), `zod` schema validation, AES-256-GCM encryption
- **Database:** MongoDB Atlas + Mongoose (14 structured collections with query sanitization & ACID transaction support)
- **Authentication:** Custom `jose` HS256 30-day rolling HttpOnly JWT sessions, `bcryptjs` password hashing, Mobile OTP signup verification, Google OAuth 2.0, Email Verification, Forgot/Reset Password
- **Payments:** Razorpay Checkout (UPI, Google Pay, PhonePe, Paytm, QR Code) with server-side payment inspection + HMAC-SHA256 webhook verification & duplicate idempotency
- **Emails & SMS:** Resend API (`RESEND_API_KEY`) with Nodemailer SMTP fallback, plus Fast2SMS / MSG91 / Twilio OTP delivery

---

## Database Collections (`src/models/`)

1. `Users` — Credentials, verified mobile number, Google OAuth ID, RBAC role (`user` | `admin`), email verification, block status, referral code, notification preferences
2. `PendingRegistrations` — TTL-indexed temporary signup records waiting on 6-digit phone OTP verification before account creation
2. `Wallets` — INR balances, total deposited, total spent, total refunded
3. `Categories` — Service categories across all 11 supported platforms
4. `Services` — Public numeric Service IDs, wholesale INR rates, min/max quantities, refill/cancel flags, external provider service mappings
5. `Orders` — Order codes/numbers, target link, quantity, charge, status lifecycle (`Pending`, `Processing`, `In Progress`, `Completed`, `Partial`, `Cancelled`, `Refunded`), refill/cancel tracking, timeline history
6. `Transactions` — Immutable financial ledger (`deposit`, `order_debit`, `order_refund`, `admin_credit`, `admin_debit`, `referral_bonus`) with unique Razorpay & webhook event IDs
7. `Providers` — External SMM panel API URLs & AES-256-GCM encrypted API keys
8. `ApiKeys` — SHA-256 hashed Reseller API keys, per-minute rate limits, and recent request logs
9. `SupportTickets` — Prioritized customer-admin support threads
10. `Coupons` — Percentage & flat INR promo codes with per-user & global limits
11. `Referrals` — Referrer-referred tracking and automatic first-deposit commission payouts
12. `Notifications` — In-app & email alerts (orders, deposits, low balance, tickets, referrals)
13. `AdminSettings` — Global website, payment, SMTP email, referral, and Reseller API controls
14. `AuditLogs` — Immutable security & admin activity log

---

## Local Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Key required values:
- `MONGODB_URI`: Your MongoDB Atlas connection string
- `JWT_SECRET` & `APP_ENCRYPTION_KEY`: Strong 64-char random hex strings
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (optional for Google Login)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (or configure dynamically in `/admin/settings`)

### 3. Seed Initial Catalog & Admin Account

```bash
npm run seed
```

This creates:
- All 11 platform categories (`Instagram`, `YouTube`, `Facebook`, `Telegram`, `TikTok`, `Twitter/X`, `LinkedIn`, `Snapchat`, `Spotify`, `Pinterest`, `Other`)
- 20 ready-to-use SMM services priced in INR
- Sample coupon `WELCOME10`
- Admin account configured via `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` (default `admin@indsmm.local` / `ChangeMeAdmin@123` — change immediately in production!)

### 4. Run Development Server & Tests

```bash
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Reseller API v2 Documentation (`POST /api/v2`)

Supports `application/x-www-form-urlencoded` and `application/json`.

| Action | Required Parameters | Example Response |
| --- | --- | --- |
| `balance` | `key`, `action=balance` | `{ "balance": "1250.00", "currency": "INR" }` |
| `services` | `key`, `action=services` | `[{ "service": 101, "name": "...", "rate": "49", "min": "50", "max": "100000", "refill": true, "cancel": true }]` |
| `add` | `key`, `action=add`, `service`, `link`, `quantity` | `{ "order": 100001 }` |
| `status` | `key`, `action=status`, `order` (or `orders` comma-separated) | `{ "charge": "49.00", "start_count": "0", "status": "In Progress", "remains": "500", "currency": "INR" }` |
| `refill` | `key`, `action=refill`, `order` | `{ "refill": "requested" }` |
| `refill_status` | `key`, `action=refill_status`, `refill` | `{ "status": "requested" }` |
| `cancel` | `key`, `action=cancel`, `orders` | `[{ "order": 100001, "cancel": 1 }]` |

---

## Razorpay Webhook Setup

1. In your Razorpay Dashboard, go to **Account & Settings → Webhooks → Add New Webhook**.
2. Set Webhook URL to: `https://your-domain.vercel.app/api/webhooks/razorpay`
3. Set Secret to the same value as `RAZORPAY_WEBHOOK_SECRET`.
4. Subscribe to events: `payment.captured`, `order.paid`, and `payment.failed`.

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project into **Vercel**.
3. Add all environment variables from `.env.example` under **Project Settings → Environment Variables** (ensure `NEXT_PUBLIC_APP_URL` matches your production domain).
4. Add your production URL (`https://your-app.vercel.app/api/auth/callback/google`) to Google Cloud Console Authorized Redirect URIs if using Google Auth.
5. Note that `vercel.json` configures a Vercel Cron job hitting `/api/cron/sync-orders` daily (secured by `CRON_SECRET`; adjust to `*/10 * * * *` if on Vercel Pro).
6. Deploy and run `npm run seed` against your Atlas cluster (or click **Initialize Default Catalog** in `/admin/services`).
