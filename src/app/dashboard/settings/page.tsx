"use client";

import { useState } from "react";
import { CheckCircle2, Mail, Lock, Save, Phone, Globe } from "lucide-react";
import { DashboardShell, DashboardUser } from "@/components/DashboardShell";
import { UserAvatar } from "@/components/UserAvatar";
import { CurrencySwitcher } from "@/components/CurrencySwitcher";
import { useCurrency } from "@/components/CurrencyProvider";
import { useToast } from "@/components/ToastProvider";

function SettingsForm({
  user,
  refreshMe,
}: {
  user: DashboardUser;
  refreshMe: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const { currency, meta, currencies } = useCurrency();
  const [name, setName] = useState(user.name);
  const [phoneInput, setPhoneInput] = useState(user.phone || "");
  const [savingPhone, setSavingPhone] = useState(false);
  const [prefs, setPrefs] = useState(user.notificationPreferences);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [resending, setResending] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, notificationPreferences: prefs }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Update failed", "error");
        return;
      }
      showToast("Profile preferences saved!", "success");
      await refreshMe();
    } finally {
      setSavingProfile(false);
    }
  }

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPwd(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Password update failed", "error");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      showToast("Password changed successfully!", "success");
    } finally {
      setSavingPwd(false);
    }
  }

  async function resendVerification() {
    setResending(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resend" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not send verification email", "error");
        return;
      }
      showToast(data.message || "Verification email sent!", "success");
    } finally {
      setResending(false);
    }
  }

  async function savePhone(e: React.FormEvent) {
    e.preventDefault();
    setSavingPhone(true);
    try {
      const res = await fetch("/api/auth/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not save mobile number", "error");
        return;
      }
      showToast(data.message || "Mobile number updated!", "success");
      await refreshMe();
    } finally {
      setSavingPhone(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Account & Notification Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your profile, email verification, low-balance alerts, and
          password.
        </p>
      </div>

      {/* Account DP & Identity */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <UserAvatar src={user.avatarUrl} name={user.name} size="lg" />
          <div className="min-w-0">
            <div className="truncate text-base font-extrabold text-slate-900">
              {user.name}
            </div>
            <div className="break-all text-xs text-slate-500">{user.email}</div>
            {user.hasGoogleLinked && (
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                Google Profile Synced
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Display Currency */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Globe className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900">
              Display Currency
            </div>
            <div className="text-xs text-slate-500">
              Currently showing prices in{" "}
              <strong className="text-slate-800">
                {meta.flag} {currency} ({meta.symbol})
              </strong>{" "}
              · {currencies.length} currencies available. Payments are processed
              in INR.
            </div>
          </div>
        </div>
        <CurrencySwitcher />
      </div>

      {/* Email Verification */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Mail className="h-5 w-5 shrink-0 text-indigo-600" />
          <div className="min-w-0">
            <div className="break-all text-sm font-bold text-slate-900">{user.email}</div>
            <div className="text-xs text-slate-500">
              {user.isVerified
                ? "Verified email address"
                : "Email verification pending"}
            </div>
          </div>
        </div>
        {user.isVerified ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verified
          </span>
        ) : (
          <button
            type="button"
            disabled={resending}
            onClick={resendVerification}
            className="shrink-0 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
          >
            {resending ? "Sending..." : "Resend Verification Link"}
          </button>
        )}
      </div>

      {/* Mobile Number */}
      <form
        onSubmit={savePhone}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div className="w-full min-w-0 sm:flex-1">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Phone className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            Mobile / WhatsApp Number
          </label>
          <input
            type="tel"
            required
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={savingPhone}
          className="w-full sm:w-auto shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 sm:py-2 text-xs font-bold text-white hover:bg-indigo-600 disabled:opacity-60"
        >
          {savingPhone ? "Saving..." : "Update Phone"}
        </button>
      </form>

      {/* Profile & Alerts */}
      <form
        onSubmit={saveProfile}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
      >
        <h2 className="text-base font-extrabold text-slate-900">
          Profile & Alert Preferences
        </h2>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Full Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div className="space-y-2.5 pt-2">
          <div className="text-xs font-bold text-slate-700">
            Email Notifications
          </div>
          {[
            {
              key: "emailOrders" as const,
              label: "Order confirmations and status updates",
            },
            {
              key: "emailTransactions" as const,
              label: "Verified wallet deposits and refunds",
            },
            {
              key: "emailLowBalance" as const,
              label: "Low wallet balance threshold alerts",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))
                }
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              {item.label}
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 rounded-xl gradient-primary px-5 py-2.5 text-xs font-bold text-white"
        >
          <Save className="h-4 w-4" />
          {savingProfile ? "Saving..." : "Save Preferences"}
        </button>
      </form>

      {/* Password */}
      <form
        onSubmit={updatePassword}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-extrabold text-slate-900">
            {user.hasPassword ? "Change Password" : "Set Account Password"}
          </h2>
        </div>

        {user.hasPassword && (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            New Password (min 8 chars)
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <button
          type="submit"
          disabled={savingPwd}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-600"
        >
          {savingPwd ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <DashboardShell>
      {({ user, refreshMe }) => (
        <SettingsForm user={user} refreshMe={refreshMe} />
      )}
    </DashboardShell>
  );
}
