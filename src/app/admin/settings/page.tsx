"use client";

import { useEffect, useState } from "react";
import { Save, Mail, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useToast } from "@/components/ToastProvider";

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [form, setForm] = useState<Record<string, any> | null>(null);
  const [smtpPassword, setSmtpPassword] = useState("");
  const [resendApiKey, setResendApiKey] = useState("");
  const [smsApiKey, setSmsApiKey] = useState("");
  const [instagramGraphToken, setInstagramGraphToken] = useState("");
  const [testingInstagram, setTestingInstagram] = useState(false);
  const [youtubeApiKey, setYoutubeApiKey] = useState("");
  const [testingYoutube, setTestingYoutube] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setForm(d?.settings || null));
  }, []);

  async function saveAll(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          ...(smtpPassword ? { smtpPassword } : {}),
          ...(resendApiKey ? { resendApiKey } : {}),
          ...(smsApiKey ? { smsApiKey } : {}),
          ...(instagramGraphToken
            ? { instagramGraphAccessToken: instagramGraphToken }
            : {}),
          ...(youtubeApiKey ? { youtubeApiKey } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save settings", "error");
        return;
      }
      setSmtpPassword("");
      setResendApiKey("");
      setSmsApiKey("");
      setInstagramGraphToken("");
      setYoutubeApiKey("");
      if (data.settings) setForm(data.settings);
      showToast("All settings saved!", "success");
    } finally {
      setSaving(false);
    }
  }

  async function sendTestEmail() {
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test_email" }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "SMTP test failed", "error");
      return;
    }
    showToast(data.message || "Test email sent!", "success");
  }

  async function testInstagramConnection() {
    setTestingInstagram(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_instagram",
          ...(instagramGraphToken
            ? { instagramGraphAccessToken: instagramGraphToken }
            : {}),
          ...(form?.instagramGraphAccountId
            ? { instagramGraphAccountId: form.instagramGraphAccountId }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Instagram API test failed", "error");
        return;
      }
      setForm((prev) =>
        prev
          ? {
              ...prev,
              instagramLastVerifiedFollowers: data.followersCount,
            }
          : prev
      );
      showToast(data.message || "Instagram Graph API connected!", "success");
    } finally {
      setTestingInstagram(false);
    }
  }

  async function testYoutubeConnection() {
    setTestingYoutube(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_youtube",
          ...(youtubeApiKey ? { youtubeApiKey } : {}),
          ...(form?.youtubeUrl ? { youtubeUrl: form.youtubeUrl } : {}),
          ...(form?.youtubeChannelId
            ? { youtubeChannelId: form.youtubeChannelId }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "YouTube channel test failed", "error");
        return;
      }
      setForm((prev) =>
        prev
          ? {
              ...prev,
              youtubeChannelId: data.channelId || prev.youtubeChannelId,
              ...(typeof data.subscriberCount === "number"
                ? { youtubeLastVerifiedSubscribers: data.subscriberCount }
                : {}),
            }
          : prev
      );
      showToast(data.message || "YouTube channel connected!", "success");
    } finally {
      setTestingYoutube(false);
    }
  }

  if (!form) {
    return (
      <AdminShell>
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <form onSubmit={saveAll} className="space-y-6 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Platform Configuration
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage Website, Payment, Email SMTP, and Reseller API settings.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl gradient-primary px-5 py-2.5 text-xs font-bold text-white"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>

        {/* Website Settings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Website Settings
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">Site Name</label>
              <input
                type="text"
                value={form.siteName || ""}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Support Email
              </label>
              <input
                type="email"
                value={form.supportEmail || ""}
                onChange={(e) =>
                  setForm({ ...form, supportEmail: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Support WhatsApp Number
              </label>
              <input
                type="text"
                placeholder="+91 94046 74152"
                value={form.supportWhatsapp || ""}
                onChange={(e) =>
                  setForm({ ...form, supportWhatsapp: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Announcement Banner
              </label>
              <input
                type="text"
                value={form.announcementBanner || ""}
                onChange={(e) =>
                  setForm({ ...form, announcementBanner: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Payment Settings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Payment & Deposit Settings
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold">
                Min Deposit (INR)
              </label>
              <input
                type="number"
                value={form.minDepositInr ?? 10}
                onChange={(e) =>
                  setForm({ ...form, minDepositInr: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Max Deposit (INR)
              </label>
              <input
                type="number"
                value={form.maxDepositInr ?? 100000}
                onChange={(e) =>
                  setForm({ ...form, maxDepositInr: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Gateway Fee Deducted (%)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={form.depositFeePercent ?? 2}
                onChange={(e) =>
                  setForm({
                    ...form,
                    depositFeePercent: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Deposit Bonus (%)
              </label>
              <input
                type="number"
                value={form.bonusPercentOnDeposit ?? 0}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bonusPercentOnDeposit: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={Boolean(form.razorpayEnabled)}
              onChange={(e) =>
                setForm({ ...form, razorpayEnabled: e.target.checked })
              }
            />
            Enable Razorpay UPI / GPay / PhonePe / Paytm / QR Gateway
          </label>
        </div>

        {/* Email & Resend Settings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900">
              Email (Resend API & SMTP Fallback)
            </h2>
            <button
              type="button"
              onClick={sendTestEmail}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700"
            >
              <Mail className="h-3.5 w-3.5" />
              Send Test Email
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">
                Resend API Key (leave blank to keep env/saved)
              </label>
              <input
                type="password"
                value={resendApiKey}
                onChange={(e) => setResendApiKey(e.target.value)}
                placeholder={form.hasResendApiKey ? "•••••••• (Configured)" : "re_..."}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Resend From Email
              </label>
              <input
                type="text"
                value={form.resendFrom || ""}
                onChange={(e) => setForm({ ...form, resendFrom: e.target.value })}
                placeholder="IndSmm Panel <onboarding@resend.dev>"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">SMTP Host</label>
              <input
                type="text"
                value={form.smtpHost || ""}
                onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
                placeholder="smtp.gmail.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">SMTP Port</label>
              <input
                type="number"
                value={form.smtpPort ?? 587}
                onChange={(e) =>
                  setForm({ ...form, smtpPort: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">SMTP User</label>
              <input
                type="text"
                value={form.smtpUser || ""}
                onChange={(e) => setForm({ ...form, smtpUser: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                SMTP Password (leave blank to keep existing)
              </label>
              <input
                type="password"
                value={smtpPassword}
                onChange={(e) => setSmtpPassword(e.target.value)}
                placeholder={form.hasSmtpPassword ? "•••••••• (Saved)" : ""}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={Boolean(form.emailNotificationsEnabled)}
              onChange={(e) =>
                setForm({
                  ...form,
                  emailNotificationsEnabled: e.target.checked,
                })
              }
            />
            Send automated order, deposit, and low-balance email alerts
          </label>
        </div>

        {/* SMS OTP Gateway */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Mobile OTP Gateway (Signup Verification)
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold">SMS Provider</label>
              <select
                value={form.smsProvider || "fast2sms"}
                onChange={(e) => setForm({ ...form, smsProvider: e.target.value })}
                className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="fast2sms">Fast2SMS (India)</option>
                <option value="msg91">MSG91 (India)</option>
                <option value="twilio">Twilio (Global)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                SMS API Key / Token (blank to keep)
              </label>
              <input
                type="password"
                value={smsApiKey}
                onChange={(e) => setSmsApiKey(e.target.value)}
                placeholder={form.hasSmsApiKey ? "•••••••• (Configured)" : "API Key"}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Template ID / Sender / From
              </label>
              <input
                type="text"
                value={form.smsSenderId || ""}
                onChange={(e) => setForm({ ...form, smsSenderId: e.target.value })}
                placeholder="Optional for Fast2SMS"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* API & Referral Settings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Reseller API, Referral & Alert Settings
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold">
                Default API Rate Limit / Min
              </label>
              <input
                type="number"
                value={form.defaultApiRateLimitPerMin ?? 60}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultApiRateLimitPerMin: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Referral Commission (%)
              </label>
              <input
                type="number"
                value={form.referralCommissionPercent ?? 5}
                onChange={(e) =>
                  setForm({
                    ...form,
                    referralCommissionPercent: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Low Balance Threshold (₹)
              </label>
              <input
                type="number"
                value={form.lowBalanceThresholdInr ?? 50}
                onChange={(e) =>
                  setForm({
                    ...form,
                    lowBalanceThresholdInr: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={Boolean(form.resellerApiEnabled)}
              onChange={(e) =>
                setForm({ ...form, resellerApiEnabled: e.target.checked })
              }
            />
            Enable Reseller API (/api/v2)
          </label>
        </div>

        {/* Instagram Profile & New-User ₹5 Follow Reward */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-slate-900">
                Instagram Profile &amp; ₹5 Login Follow Bonus
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Displays official @indsmm.shop link sitewide and automatically
                verifies follower increases using Meta&apos;s official Instagram
                Graph API before crediting bonus funds.
              </p>
            </div>
            <button
              type="button"
              disabled={testingInstagram}
              onClick={testInstagramConnection}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50 px-3 py-1.5 text-xs font-bold text-pink-800 hover:bg-pink-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${testingInstagram ? "animate-spin" : ""}`}
              />
              {testingInstagram ? "Testing..." : "Test Instagram Connection"}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold">
                Official Instagram Profile URL
              </label>
              <input
                type="url"
                value={form.instagramUrl || ""}
                onChange={(e) =>
                  setForm({ ...form, instagramUrl: e.target.value })
                }
                placeholder="https://www.instagram.com/indsmm.shop/"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Follow Bonus Amount (₹)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="500"
                value={form.instagramFollowRewardInr ?? 5}
                onChange={(e) =>
                  setForm({
                    ...form,
                    instagramFollowRewardInr: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">
                Instagram Graph API Access Token (leave blank to keep saved)
              </label>
              <input
                type="password"
                value={instagramGraphToken}
                onChange={(e) => setInstagramGraphToken(e.target.value)}
                placeholder={
                  form.hasInstagramGraphToken
                    ? "•••••••• (Configured)"
                    : "Paste Meta IGAA... or EAA... token"
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                IG Business Account ID (Optional for Facebook Graph token)
              </label>
              <input
                type="text"
                value={form.instagramGraphAccountId || ""}
                onChange={(e) =>
                  setForm({ ...form, instagramGraphAccountId: e.target.value })
                }
                placeholder="Leave blank if using Instagram Login token (IG...)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 font-bold">
              <input
                type="checkbox"
                checked={form.instagramFollowRewardEnabled !== false}
                onChange={(e) =>
                  setForm({
                    ...form,
                    instagramFollowRewardEnabled: e.target.checked,
                  })
                }
              />
              Enable Instagram Follow Bonus Popup on User Login
            </label>
            {typeof form.instagramLastVerifiedFollowers === "number" && (
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                Last Synced Followers:{" "}
                {form.instagramLastVerifiedFollowers.toLocaleString("en-IN")}
              </span>
            )}
          </div>
        </div>

        {/* YouTube Channel & ₹5 Subscribe Reward */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-slate-900">
                YouTube Channel &amp; ₹5 Login Subscribe Bonus
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Promotes @AnjanZV in user login modal and verifies each user&apos;s
                YouTube subscription cleanly via Google YouTube Data API v3 before
                crediting ₹5.
              </p>
            </div>
            <button
              type="button"
              disabled={testingYoutube}
              onClick={testYoutubeConnection}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${testingYoutube ? "animate-spin" : ""}`}
              />
              {testingYoutube ? "Testing..." : "Test YouTube Channel"}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold">
                Official YouTube Channel URL
              </label>
              <input
                type="url"
                value={form.youtubeUrl || ""}
                onChange={(e) =>
                  setForm({ ...form, youtubeUrl: e.target.value })
                }
                placeholder="https://www.youtube.com/@AnjanZV/"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Subscribe Bonus Amount (₹)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="500"
                value={form.youtubeSubscribeRewardInr ?? 5}
                onChange={(e) =>
                  setForm({
                    ...form,
                    youtubeSubscribeRewardInr: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold">
                YouTube Channel ID (UC...)
              </label>
              <input
                type="text"
                value={form.youtubeChannelId || ""}
                onChange={(e) =>
                  setForm({ ...form, youtubeChannelId: e.target.value })
                }
                placeholder="UCMrEHA84BFtI3l5RRbkCT3g"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold">
                Verification Method
              </label>
              <select
                value={form.youtubeVerificationMode || "oauth_subscription"}
                onChange={(e) =>
                  setForm({ ...form, youtubeVerificationMode: e.target.value })
                }
                className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="oauth_subscription">
                  Google YouTube OAuth Check (Exact +1)
                </option>
                <option value="channel_count">
                  Public Subscriber Count (+API Key)
                </option>
              </select>
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold">
                YouTube Data API Key (Optional)
              </label>
              <input
                type="password"
                value={youtubeApiKey}
                onChange={(e) => setYoutubeApiKey(e.target.value)}
                placeholder={
                  form.hasYoutubeApiKey ? "•••••••• (Configured)" : "AIza..."
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 font-bold">
              <input
                type="checkbox"
                checked={form.youtubeSubscribeRewardEnabled !== false}
                onChange={(e) =>
                  setForm({
                    ...form,
                    youtubeSubscribeRewardEnabled: e.target.checked,
                  })
                }
              />
              Enable YouTube Subscribe Bonus Popup on User Login
            </label>
            {typeof form.youtubeLastVerifiedSubscribers === "number" && (
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                Last Synced Subscribers:{" "}
                {form.youtubeLastVerifiedSubscribers.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          {(form.youtubeVerificationMode || "oauth_subscription") ===
            "oauth_subscription" && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-950">
              <span className="font-bold">Google OAuth Checklist:</span> In
              Google Cloud Console, enable{" "}
              <span className="font-semibold">YouTube Data API v3</span> under
              APIs &amp; Services. While OAuth Consent Screen is in{" "}
              <span className="font-semibold">Testing</span>, add tester emails
              under <span className="font-semibold">Audience / Test users</span>{" "}
              to avoid{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5">
                403: access_denied
              </code>
              ; for all public customers, click{" "}
              <span className="font-semibold">Publish App</span> and verify scope{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5">
                youtube.readonly
              </code>
              .
            </div>
          )}
        </div>
      </form>
    </AdminShell>
  );
}
