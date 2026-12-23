import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, SITE_NAME, webPageJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Privacy Policy & Data Protection",
  description:
    "How AS IndSmm handles account emails, verified phone numbers, Razorpay payment references, and encryption without storing social media passwords.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <JsonLd
        data={webPageJsonLd({
          title: `Privacy Policy — ${SITE_NAME}`,
          description: "Privacy and security commitments for AS IndSmm users.",
          path: "/privacy-policy",
        })}
      />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ name: "Privacy Policy", path: "/privacy-policy" }]}
          />
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
            <h1 className="text-[clamp(1.65rem,5vw,2.25rem)] font-extrabold text-slate-900">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Last updated: December 2026
            </p>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  1. Information We Collect
                </h2>
                <p className="mt-1">
                  We collect only information necessary to operate your SMM
                  panel account: name, email address, verified mobile number,
                  hashed authentication credentials, public target URLs
                  submitted for orders, and payment reference identifiers from
                  Razorpay. We never request or store your social media account
                  passwords.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  2. Payment Security
                </h2>
                <p className="mt-1">
                  All UPI, Google Pay, PhonePe, Paytm, and QR deposits are
                  processed securely via Razorpay. We verify payment status
                  server-side using cryptographic signatures and webhooks, and
                  do not store raw card numbers or UPI PINs.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  3. Data Confidentiality &amp; Security
                </h2>
                <p className="mt-1">
                  Passwords are protected with bcrypt hashing, reseller API keys
                  are stored as SHA-256 hashes, and sensitive third-party
                  provider credentials are encrypted at rest with AES-256-GCM.
                </p>
              </section>
            </div>
            <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
              <section>
                <h2 className="text-base font-bold text-slate-900">4. Cookies &amp; Analytics</h2>
                <p className="mt-1">
                  We use essential cookies and analytics to improve site performance and understand aggregate usage. You can control analytics consent through the cookie banner; denying analytics does not affect core ordering or wallet functionality.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  5. Google &amp; YouTube API Services Disclosure
                </h2>
                <p className="mt-1">
                  If you choose to sign in with Google, IndSmm receives only your
                  basic profile name, email address, and profile picture URL. If
                  you optionally click to verify your YouTube subscription to our
                  official channel, IndSmm requests temporary read-only access (
                  <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
                    youtube.readonly
                  </code>
                  ) solely to verify that subscription once in memory and credit
                  your reward. We do not store YouTube OAuth access tokens, read
                  your private videos, or sell or transfer Google user data to
                  third parties. You can revoke IndSmm access anytime at{" "}
                  <a
                    href="https://myaccount.google.com/permissions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-indigo-700 underline hover:text-indigo-800"
                  >
                    Google Account Permissions
                  </a>
                  . IndSmm&apos;s use and transfer of information received from
                  Google APIs adheres to the{" "}
                  <a
                    href="https://developers.google.com/terms/api-services-user-data-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-indigo-700 underline hover:text-indigo-800"
                  >
                    Google API Services User Data Policy
                  </a>
                  , including the Limited Use requirements.
                </p>
              </section>
              <section>
                <h2 className="text-base font-bold text-slate-900">
                  6. Contact &amp; Data Requests
                </h2>
                <p className="mt-1">
                  For privacy questions, data access, or deletion requests, contact support through our{" "}
                  <Link
                    href="/contact"
                    className="font-semibold text-indigo-700 underline hover:text-indigo-800"
                  >
                    Contact page
                  </Link>{" "}
                  or email{" "}
                  <span className="font-semibold text-slate-800">
                    indsmmshop@gmail.com
                  </span>
                  . We respond to legitimate requests within a reasonable timeframe and verify identity before disclosing account data.
                </p>
              </section>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
