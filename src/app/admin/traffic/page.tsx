"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Globe,
  Monitor,
  RefreshCw,
  Smartphone,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AnalyticsChart } from "@/components/AnalyticsChart";
import { formatDateTime, formatNumber } from "@/lib/utils";

interface TrafficPayload {
  summary: {
    activeVisitors5m: number;
    views1h: number;
    unique1h: number;
    views24h: number;
    unique24h: number;
    views7d: number;
    unique7d: number;
    views30d: number;
    unique30d: number;
  };
  activePages5m: { _id: string; count: number }[];
  hourlySeries: { date: string; views: number }[];
  topPages: { _id: string; views: number; uniqueVisitors: number }[];
  topReferrers: { _id: string; views: number }[];
  byDevice: { _id: string; views: number }[];
  byBrowser: { _id: string; views: number }[];
  byOs: { _id: string; views: number }[];
  topLocations: { _id: { country: string; city: string }; views: number }[];
  recentHits: {
    _id: string;
    path: string;
    referrer: string;
    deviceType: string;
    browser: string;
    os: string;
    country: string;
    city: string;
    createdAt: string;
  }[];
}

export default function AdminTrafficPage() {
  const [data, setData] = useState<TrafficPayload | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTraffic = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/traffic", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/traffic", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (active && d) setData(d);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      void loadTraffic();
    }, 10000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadTraffic]);

  const s = data?.summary;

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Real-Time Website Traffic
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Live visitors, pageviews, traffic sources, devices, locations, and
              real-time hit stream.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                autoRefresh
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  autoRefresh ? "bg-emerald-600 animate-pulse" : "bg-slate-400"
                }`}
              />
              {autoRefresh ? "Live (10s)" : "Paused"}
            </button>
            <button
              type="button"
              onClick={() => void loadTraffic()}
              className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: "Active Now (5m)",
              val: formatNumber(s?.activeVisitors5m ?? 0),
              sub: "Live visitors online",
              icon: Activity,
              accent: "text-emerald-700",
            },
            {
              label: "Last 1 Hour",
              val: formatNumber(s?.views1h ?? 0),
              sub: `${formatNumber(s?.unique1h ?? 0)} unique visitors`,
              icon: Users,
              accent: "text-indigo-700",
            },
            {
              label: "Last 24 Hours",
              val: formatNumber(s?.views24h ?? 0),
              sub: `${formatNumber(s?.unique24h ?? 0)} unique visitors`,
              icon: Globe,
              accent: "text-blue-700",
            },
            {
              label: "Last 7 Days",
              val: formatNumber(s?.views7d ?? 0),
              sub: `${formatNumber(s?.unique7d ?? 0)} unique visitors`,
              icon: Monitor,
              accent: "text-slate-900",
            },
            {
              label: "Last 30 Days",
              val: formatNumber(s?.views30d ?? 0),
              sub: `${formatNumber(s?.unique30d ?? 0)} unique visitors`,
              icon: Smartphone,
              accent: "text-slate-900",
            },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">
                  {c.label}
                </span>
                <c.icon className={`h-4 w-4 ${c.accent}`} />
              </div>
              <div className={`mt-2 text-2xl font-extrabold ${c.accent}`}>
                {c.val}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{c.sub}</div>
            </div>
          ))}
        </div>

        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900 mb-3">
            Hourly Pageviews (Last 24 Hours)
          </h2>
          <AnalyticsChart
            data={(data?.hourlySeries || []).map((h) => ({
              date: h.date,
              orders: h.views,
              value: h.views,
            }))}
            valueLabel="Pageviews"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Top Pages (30 Days)
            </h2>
            <div className="space-y-2 text-xs">
              {(data?.topPages || []).map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 gap-2"
                >
                  <span className="min-w-0 font-mono font-bold text-slate-800 truncate">
                    {p._id}
                  </span>
                  <span className="shrink-0 font-bold text-indigo-700">
                    {formatNumber(p.views)} ({formatNumber(p.uniqueVisitors)} uniq)
                  </span>
                </div>
              ))}
              {(!data || data.topPages.length === 0) && (
                <p className="text-slate-400">No traffic recorded yet.</p>
              )}
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Traffic Sources &amp; Devices
            </h2>
            <div className="space-y-2 text-xs">
              {(data?.topReferrers || []).map((r) => (
                <div
                  key={r._id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2"
                >
                  <span className="min-w-0 truncate font-bold text-slate-800">{r._id}</span>
                  <span className="shrink-0 font-extrabold text-slate-900">
                    {formatNumber(r.views)}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                {(data?.byDevice || []).map((d) => (
                  <span
                    key={d._id}
                    className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-800 capitalize"
                  >
                    {d._id}: {formatNumber(d.views)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Top Locations &amp; Browsers
            </h2>
            <div className="space-y-2 text-xs">
              {(data?.topLocations || []).map((loc, idx) => (
                <div
                  key={`${loc._id.country}-${loc._id.city}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2"
                >
                  <span className="min-w-0 truncate font-bold text-slate-800">
                    {loc._id.city !== "Unknown"
                      ? `${loc._id.city}, ${loc._id.country}`
                      : loc._id.country}
                  </span>
                  <span className="shrink-0 font-extrabold text-slate-900">
                    {formatNumber(loc.views)}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                {(data?.byBrowser || []).map((b) => (
                  <span
                    key={b._id}
                    className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700"
                  >
                    {b._id}: {formatNumber(b.views)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-900 mb-3">
            Live Visitor Hits Stream (Latest 25)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Page</th>
                  <th className="px-3 py-2.5">Source</th>
                  <th className="px-3 py-2.5">Device / OS</th>
                  <th className="px-3 py-2.5">Location</th>
                  <th className="px-3 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentHits || []).map((hit) => (
                  <tr key={hit._id}>
                    <td className="px-3 py-2.5 max-w-[180px] truncate font-mono font-bold text-indigo-700">
                      {hit.path}
                    </td>
                    <td className="px-3 py-2.5 max-w-[180px] truncate text-slate-700">{hit.referrer}</td>
                    <td className="px-3 py-2.5 text-slate-600 capitalize">
                      {hit.deviceType} · {hit.browser} ({hit.os})
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {hit.city !== "Unknown"
                        ? `${hit.city}, ${hit.country}`
                        : hit.country}
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatDateTime(hit.createdAt)}
                    </td>
                  </tr>
                ))}
                {(!data || data.recentHits.length === 0) && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-8 text-center text-slate-400"
                    >
                      Waiting for live visitor hits...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
