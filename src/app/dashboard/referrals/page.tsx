"use client";

import { useEffect, useState } from "react";
import { Gift, Copy, Users, IndianRupee } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime, formatInr } from "@/lib/utils";

interface ReferralItem {
  _id: string;
  referredUserId?: { name: string; email: string; createdAt: string };
  commissionPercent: number;
  totalRewardEarned: number;
  status: string;
  createdAt: string;
}

export default function ReferralsPage() {
  const { showToast } = useToast();
  const [referralCode, setReferralCode] = useState("");
  const [commissionPercent, setCommissionPercent] = useState(5);
  const [minDeposit, setMinDeposit] = useState(100);
  const [totalEarned, setTotalEarned] = useState(0);
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [origin, setOrigin] = useState("https://your-domain.vercel.app");

  useEffect(() => {
    let active = true;
    fetch("/api/referrals", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active) return;
        if (typeof window !== "undefined") setOrigin(window.location.origin);
        if (!d) return;
        setReferralCode(d.referralCode || "");
        setCommissionPercent(d.commissionPercent ?? 5);
        setMinDeposit(d.minReferralDepositInr ?? 100);
        setTotalEarned(d.totalEarned ?? 0);
        setReferrals(d.referrals || []);
      });
    return () => {
      active = false;
    };
  }, []);

  const refUrl = `${origin}/register?ref=${referralCode}`;

  function copyLink(text: string) {
    navigator.clipboard.writeText(text);
    showToast("Copied to clipboard!", "success");
  }

  return (
    <DashboardShell>
      {() => (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Affiliate & Referral Program
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Invite creators or agencies and earn {commissionPercent}% wallet
              commission when they complete their first verified deposit of{" "}
              {formatInr(minDeposit)}+.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl gradient-primary p-5 text-white shadow-md">
              <Gift className="h-5 w-5 text-indigo-100" />
              <div className="mt-2 text-xs text-indigo-100">Commission Rate</div>
              <div className="text-2xl font-extrabold">{commissionPercent}%</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <Users className="h-5 w-5 text-indigo-600" />
              <div className="mt-2 text-xs text-slate-500">Invited Signups</div>
              <div className="text-2xl font-extrabold text-slate-900">
                {referrals.length}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <IndianRupee className="h-5 w-5 text-emerald-600" />
              <div className="mt-2 text-xs text-slate-500">Total Earned</div>
              <div className="text-2xl font-extrabold text-emerald-600">
                {formatInr(totalEarned)}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900">
              Your Referral Invite Link
            </h2>
            <div className="mt-3 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={refUrl}
                className="w-full min-w-0 sm:flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-700"
              />
              <button
                type="button"
                onClick={() => copyLink(refUrl)}
                className="inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl gradient-primary px-4 py-2.5 text-xs font-bold text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900 mb-3">
              Referral History
            </h2>
            {referrals.length === 0 ? (
              <p className="text-xs text-slate-500">
                No referrals yet. Share your link to start earning!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Invited User</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Reward</th>
                      <th className="px-3 py-2.5">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {referrals.map((r) => (
                      <tr key={r._id}>
                        <td className="px-3 py-3 font-semibold text-slate-900">
                          {r.referredUserId?.name || "User"}
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="px-3 py-3 font-bold text-emerald-700 whitespace-nowrap">
                          {formatInr(r.totalRewardEarned)}
                        </td>
                        <td className="px-3 py-3 text-slate-500 whitespace-nowrap">
                          {formatDateTime(r.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
