"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, Copy, RefreshCw, ShieldAlert, Terminal } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime } from "@/lib/utils";

interface ApiUsageLog {
  action: string;
  statusCode: number;
  ipAddress: string;
  details: string;
  createdAt: string;
}

interface ApiKeyInfo {
  keyPrefix: string;
  rateLimitPerMinute: number;
  totalRequests: number;
  lastUsedAt?: string;
  isActive: boolean;
  usageLogs: ApiUsageLog[];
}

export default function ResellerApiPage() {
  const { showToast } = useToast();
  const [apiEnabled, setApiEnabled] = useState(true);
  const [apiKey, setApiKey] = useState<ApiKeyInfo | null>(null);
  const [newRawKey, setNewRawKey] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [origin, setOrigin] = useState("https://your-domain.vercel.app");

  const loadKey = useCallback(async () => {
    const res = await fetch("/api/reseller/key", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setApiEnabled(Boolean(data.resellerApiEnabled));
      setApiKey(data.apiKey);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/reseller/key", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (typeof window !== "undefined") {
          setOrigin(window.location.origin);
        }
        if (data) {
          setApiEnabled(Boolean(data.resellerApiEnabled));
          setApiKey(data.apiKey);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleGenerateKey() {
    setGenerating(true);
    try {
      const res = await fetch("/api/reseller/key", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not generate key", "error");
        return;
      }
      setNewRawKey(data.rawKey || "");
      showToast(data.message || "API key generated", "success");
      await loadKey();
    } catch {
      showToast("Error generating API key", "error");
    } finally {
      setGenerating(false);
    }
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text);
    showToast("Copied to clipboard!", "success");
  }

  return (
    <DashboardShell>
      {() => (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Reseller API v2 & Usage Telemetry
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Connect child panels, automation scripts, or custom SaaS backends
              via standard POST endpoints.
            </p>
          </div>

          {!apiEnabled && (
            <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Reseller API access is currently paused by the platform administrator.
            </div>
          )}

          {/* API Key Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl gradient-primary text-white">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Your Reseller API Key
                  </h2>
                  <p className="break-all text-xs text-slate-500">
                    Endpoint: <code className="font-mono">{origin}/api/v2</code>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerateKey}
                disabled={generating}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl gradient-primary px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${generating ? "animate-spin" : ""}`} />
                {apiKey ? "Regenerate API Key" : "Generate API Key"}
              </button>
            </div>

            {newRawKey && (
              <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 sm:p-4">
                <div className="text-xs font-bold text-emerald-900">
                  Copy your new secret API key now (shown once for security):
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <code className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 border border-emerald-200">
                    {newRawKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(newRawKey)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                </div>
              </div>
            )}

            {apiKey && (
              <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <div className="text-slate-500">Active Key Prefix</div>
                  <div className="mt-1 font-mono font-bold text-slate-900">
                    {apiKey.keyPrefix}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <div className="text-slate-500">Rate Limit</div>
                  <div className="mt-1 font-bold text-slate-900">
                    {apiKey.rateLimitPerMinute} req / min
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <div className="text-slate-500">Total Requests</div>
                  <div className="mt-1 font-bold text-slate-900">
                    {apiKey.totalRequests}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <div className="text-slate-500">Last Used</div>
                  <div className="mt-1 font-bold text-slate-900">
                    {apiKey.lastUsedAt
                      ? formatDateTime(apiKey.lastUsedAt)
                      : "Never"}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* API Docs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2">
              <Terminal className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-extrabold text-slate-900">
                API v2 Specification
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2 text-xs">
              {[
                {
                  action: "balance",
                  params: "key, action=balance",
                  resp: `{ "balance": "1250.50", "currency": "INR" }`,
                },
                {
                  action: "services",
                  params: "key, action=services",
                  resp: `[{ "service": 101, "name": "...", "rate": "49", "min": "50", "max": "100000", "refill": true, "cancel": true }]`,
                },
                {
                  action: "add",
                  params: "key, action=add, service, link, quantity",
                  resp: `{ "order": 100042 }`,
                },
                {
                  action: "status",
                  params: "key, action=status, order (or comma-separated orders)",
                  resp: `{ "charge": "49.00", "start_count": "1200", "status": "In Progress", "remains": "400", "currency": "INR" }`,
                },
                {
                  action: "refill",
                  params: "key, action=refill, order",
                  resp: `{ "refill": "requested" }`,
                },
                {
                  action: "cancel",
                  params: "key, action=cancel, orders",
                  resp: `[{ "order": 100042, "cancel": 1 }]`,
                },
              ].map((doc) => (
                <div
                  key={doc.action}
                  className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4"
                >
                  <div className="break-all font-mono font-bold text-indigo-700">
                    POST {origin}/api/v2 · action={doc.action}
                  </div>
                  <div className="mt-1 text-slate-600">
                    <strong>Params:</strong> {doc.params}
                  </div>
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-2.5 font-mono text-[11px] text-emerald-300">
                    {doc.resp}
                  </pre>
                </div>
              ))}
            </div>
          </div>

          {/* Usage Logs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900 mb-3">
              Recent API Usage Logs
            </h2>
            {!apiKey || apiKey.usageLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No API requests recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Action</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Details</th>
                      <th className="px-3 py-2.5">IP</th>
                      <th className="px-3 py-2.5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {apiKey.usageLogs.map((log, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2.5 font-mono font-bold text-indigo-700">
                          {log.action}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 font-bold ${
                              log.statusCode < 300
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {log.statusCode}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">{log.details}</td>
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
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
