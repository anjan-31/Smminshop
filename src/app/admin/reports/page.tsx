"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime, formatInr, formatNumber } from "@/lib/utils";

interface ReportsPayload {
  byPlatform: { _id: string; orders: number; revenue: number; units: number }[];
  topServices: {
    _id: string;
    serviceId: number;
    orders: number;
    revenue: number;
  }[];
  paymentBreakdown: { _id: string; count: number; total: number }[];
  auditLogs: {
    _id: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId: string;
    ipAddress: string;
    createdAt: string;
  }[];
  instagramClaims: {
    _id: string;
    email: string;
    phone?: string;
    instagramUsername?: string;
    baselineFollowers: number;
    verifiedFollowers?: number;
    rewardAmountInr: number;
    status: string;
    claimedAt?: string;
    startedAt: string;
  }[];
  youtubeClaims?: {
    _id: string;
    email: string;
    youtubeHandle?: string;
    verificationMethod: string;
    baselineSubscribers: number;
    verifiedSubscribers?: number;
    rewardAmountInr: number;
    status: string;
    claimedAt?: string;
    startedAt: string;
  }[];
  referrals: {
    _id: string;
    referralCode: string;
    status: string;
    rewardAmount?: number;
    referrerId?: { name: string; email: string };
    referredUserId?: { name: string; email: string };
    createdAt: string;
  }[];
  apiKeys: {
    _id: string;
    name: string;
    keyPrefix: string;
    usageCount: number;
    isActive: boolean;
    lastUsedAt?: string;
    userId?: { name: string; email: string };
  }[];
}

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<ReportsPayload | null>(null);

  const loadReports = useCallback(async () => {
    const r = await fetch("/api/admin/reports", { cache: "no-store" });
    if (r.ok) setData(await r.json());
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/reports", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setData(d);
      });
    return () => {
      active = false;
    };
  }, []);

  async function toggleApiKey(apiKeyId: string, nextActive: boolean) {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKeyId, isActive: nextActive }),
    });
    const out = await res.json();
    if (!res.ok) {
      showToast(out.error || "Unable to update API key", "error");
      return;
    }
    showToast(out.message || "Updated", "success");
    loadReports();
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Reports, Growth, API Keys &amp; Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Platform revenue aggregations, Instagram ₹5 follow claims, referral
            rewards, reseller API keys, and immutable security audit events.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Revenue by Social Platform
            </h2>
            <div className="space-y-2.5 text-xs">
              {(data?.byPlatform || []).map((p) => (
                <div
                  key={p._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5"
                >
                  <PlatformBadge platform={p._id} />
                  <div className="text-right">
                    <span className="font-extrabold text-slate-900">
                      {formatInr(p.revenue)}
                    </span>
                    <span className="ml-2 text-slate-500">
                      ({formatNumber(p.orders)} orders)
                    </span>
                  </div>
                </div>
              ))}
              {(!data || data.byPlatform.length === 0) && (
                <p className="text-slate-400">No order analytics yet.</p>
              )}
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Top Performing Services
            </h2>
            <div className="space-y-2.5 text-xs">
              {(data?.topServices || []).map((s) => (
                <div
                  key={s._id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 gap-3"
                >
                  <div className="min-w-0 truncate font-semibold text-slate-900">
                    #{s.serviceId} · {s._id}
                  </div>
                  <div className="shrink-0 font-extrabold text-indigo-700">
                    {formatInr(s.revenue)} ({s.orders})
                  </div>
                </div>
              ))}
              {(!data || data.topServices.length === 0) && (
                <p className="text-slate-400">No service data yet.</p>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Instagram ₹5 Follow Claims ({data?.instagramClaims?.length ?? 0})
            </h2>
            <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
              {(data?.instagramClaims || []).map((c) => (
                <div
                  key={c._id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {c.email}{" "}
                      {c.instagramUsername ? `(@${c.instagramUsername})` : ""}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Followers: {c.baselineFollowers} →{" "}
                      {c.verifiedFollowers ?? "Pending"} ·{" "}
                      {formatDateTime(c.claimedAt || c.startedAt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-extrabold text-slate-900">
                      {formatInr(c.rewardAmountInr)}
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                </div>
              ))}
              {(!data || data.instagramClaims.length === 0) && (
                <p className="text-slate-400">No Instagram follow claims yet.</p>
              )}
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Reseller API Keys Control ({data?.apiKeys?.length ?? 0})
            </h2>
            <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
              {(data?.apiKeys || []).map((k) => (
                <div
                  key={k._id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {k.userId?.email || "User"} ·{" "}
                      <span className="font-mono">{k.keyPrefix}...</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {k.name} · {formatNumber(k.usageCount)} calls
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleApiKey(k._id, !k.isActive)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-bold ${
                      k.isActive
                        ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    {k.isActive ? "Revoke" : "Re-Enable"}
                  </button>
                </div>
              ))}
              {(!data || data.apiKeys.length === 0) && (
                <p className="text-slate-400">No reseller API keys generated.</p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-900 mb-3">
            YouTube ₹5 Subscribe Claims ({data?.youtubeClaims?.length ?? 0})
          </h2>
          <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
            {(data?.youtubeClaims || []).map((c) => (
              <div
                key={c._id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">
                    {c.email}{" "}
                    {c.youtubeHandle ? `(@${c.youtubeHandle})` : ""}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {c.verificationMethod === "oauth_subscription"
                      ? "Google OAuth Exact Check"
                      : `Subscribers: ${c.baselineSubscribers} → ${
                          c.verifiedSubscribers ?? "Pending"
                        }`}{" "}
                    · {formatDateTime(c.claimedAt || c.startedAt)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold text-slate-900">
                    {formatInr(c.rewardAmountInr)}
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              </div>
            ))}
            {(!data || !data.youtubeClaims || data.youtubeClaims.length === 0) && (
              <p className="text-slate-400">No YouTube subscribe claims yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-900 mb-3">
            Security &amp; Admin Audit Trail
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Actor</th>
                  <th className="px-3 py-2.5">Target</th>
                  <th className="px-3 py-2.5">IP</th>
                  <th className="px-3 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.auditLogs || []).map((log) => (
                  <tr key={log._id}>
                    <td className="px-3 py-2.5 font-mono font-bold text-indigo-700">
                      {log.action}
                    </td>
                    <td className="px-3 py-2.5 break-all">
                      {log.actorEmail} ({log.actorRole})
                    </td>
                    <td className="px-3 py-2.5 break-all font-mono text-slate-500">
                      {log.targetType} {log.targetId}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-400">
                      {log.ipAddress}
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
