"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Download, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime, SUPPORTED_PLATFORMS } from "@/lib/utils";

interface ProviderRow {
  _id: string;
  name: string;
  apiUrl: string;
  apiKeyHint: string;
  balance: number;
  currency: string;
  isActive: boolean;
  autoSyncServices?: boolean;
  priceMultiplier?: number;
  syncIntervalMinutes?: number;
  lastStatus: string;
  lastSyncAt?: string;
  lastServiceSyncAt?: string;
  lastServiceSyncStatus?: string;
  syncedServicesCount?: number;
}

interface RemoteSvc {
  service: string | number;
  name: string;
  category?: string;
  rate: string | number;
  min: string | number;
  max: string | number;
}

export default function AdminProvidersPage() {
  const { showToast } = useToast();
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [apiUrl, setApiUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [priceMultiplier, setPriceMultiplier] = useState("3");
  const [autoSyncServices, setAutoSyncServices] = useState(true);
  const [syncIntervalMinutes, setSyncIntervalMinutes] = useState("60");
  const [syncingProviderId, setSyncingProviderId] = useState<string | null>(null);

  const [importProvider, setImportProvider] = useState<ProviderRow | null>(null);
  const [remoteServices, setRemoteServices] = useState<RemoteSvc[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [markupPercent, setMarkupPercent] = useState("30");
  const [importPlatform, setImportPlatform] = useState("Instagram");
  const [loadingRemote, setLoadingRemote] = useState(false);

  const loadProviders = useCallback(async () => {
    const res = await fetch("/api/admin/providers", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setProviders(data.providers || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/providers", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (active && d) setProviders(d.providers || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function createProvider(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        apiUrl,
        apiKey,
        currency,
        isActive: true,
        autoSyncServices,
        priceMultiplier: Number(priceMultiplier || 3),
        syncIntervalMinutes: Number(syncIntervalMinutes || 60),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to add provider", "error");
      return;
    }
    showToast("Provider saved with AES-256 encrypted API key!", "success");
    setModalOpen(false);
    setName("");
    setApiUrl("");
    setApiKey("");
    loadProviders();
  }

  async function testBalance(id: string) {
    const res = await fetch(`/api/admin/providers/${id}/test`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Connection failed", "error");
    } else {
      showToast(data.message || "Connected!", "success");
    }
    loadProviders();
  }

  async function syncAllServices(id: string) {
    setSyncingProviderId(id);
    try {
      const res = await fetch(`/api/admin/providers/${id}/sync-services`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Service sync failed", "error");
      } else {
        showToast(data.message || "Provider services synced!", "success");
      }
      loadProviders();
    } finally {
      setSyncingProviderId(null);
    }
  }

  async function toggleAutoSync(p: ProviderRow) {
    const nextVal = !p.autoSyncServices;
    const res = await fetch(`/api/admin/providers/${p._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoSyncServices: nextVal }),
    });
    if (res.ok) {
      showToast(
        nextVal
          ? `Hourly auto-sync enabled for ${p.name}`
          : `Auto-sync paused for ${p.name}`,
        "success"
      );
      loadProviders();
    }
  }

  async function openImport(p: ProviderRow) {
    setImportProvider(p);
    setRemoteServices([]);
    setSelectedIds([]);
    setLoadingRemote(true);
    try {
      const res = await fetch(`/api/admin/providers/${p._id}/services`);
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not fetch services", "error");
        return;
      }
      setRemoteServices((data.services || []).slice(0, 120));
    } finally {
      setLoadingRemote(false);
    }
  }

  async function runImport() {
    if (!importProvider || selectedIds.length === 0) return;
    const items = remoteServices.filter((s) =>
      selectedIds.includes(String(s.service))
    );
    const res = await fetch(
      `/api/admin/providers/${importProvider._id}/services`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          markupPercent: Number(markupPercent),
          platform: importPlatform,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Import failed", "error");
      return;
    }
    showToast(data.message || "Services imported!", "success");
    setImportProvider(null);
  }

  async function deleteProvider(id: string) {
    if (!confirm("Delete this provider? Linked services will become manual."))
      return;
    const res = await fetch(`/api/admin/providers/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Provider removed", "info");
      loadProviders();
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              External SMM Providers
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Configure upstream v2 API providers with encrypted credentials and
              import/map services dynamically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Provider
          </button>
        </div>

        {providers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            No external providers configured yet. Add any v2 SMM API provider to
            enable automatic order forwarding and balance checks.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {providers.map((p) => (
              <div
                key={p._id}
                className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-words text-base font-extrabold text-slate-900">
                      {p.name}
                    </h2>
                    <div className="break-all font-mono text-[11px] text-slate-500">
                      {p.apiUrl}
                    </div>
                  </div>
                  <StatusBadge status={p.isActive ? "active" : "disabled"} />
                </div>

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="min-w-0">
                    <div className="text-slate-400">Encrypted Key</div>
                    <div className="break-all font-mono font-bold text-slate-700">
                      {p.apiKeyHint}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Provider Balance</div>
                    <div className="font-extrabold text-slate-900">
                      {p.balance} {p.currency}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 space-y-1">
                  <div>
                    Status: <strong>{p.lastStatus}</strong>
                    {p.lastSyncAt
                      ? ` · Checked ${formatDateTime(p.lastSyncAt)}`
                      : ""}
                  </div>
                  <div>
                    Auto-Sync:{" "}
                    <strong>
                      {p.autoSyncServices
                        ? `Every ${p.syncIntervalMinutes || 60}m @ ${p.priceMultiplier || 3}x`
                        : "Paused"}
                    </strong>
                    {typeof p.syncedServicesCount === "number" && p.syncedServicesCount > 0
                      ? ` · ${p.syncedServicesCount} mapped`
                      : ""}
                    {p.lastServiceSyncAt
                      ? ` · Last sync ${formatDateTime(p.lastServiceSyncAt)}`
                      : ""}
                  </div>
                  {p.lastServiceSyncStatus && (
                    <div className="break-words text-slate-600">{p.lastServiceSyncStatus}</div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => testBalance(p._id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Test Balance
                  </button>
                  <button
                    type="button"
                    disabled={syncingProviderId === p._id}
                    onClick={() => syncAllServices(p._id)}
                    className="inline-flex items-center gap-1 rounded-xl gradient-primary px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        syncingProviderId === p._id ? "animate-spin" : ""
                      }`}
                    />
                    {syncingProviderId === p._id
                      ? "Syncing..."
                      : `Sync All (${p.priceMultiplier || 3}x)`}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAutoSync(p)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {p.autoSyncServices ? "Pause Auto-Sync" : "Enable Auto-Sync"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openImport(p)}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Pick Import
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteProvider(p._id)}
                    className="ml-auto rounded-xl border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Provider Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
            <form
              onSubmit={createProvider}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  Configure External SMM Provider
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="shrink-0 p-1 text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Provider Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Upstream Direct SMM"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  API v2 URL
                </label>
                <input
                  type="url"
                  required
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://example-provider.com/api/v2"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Provider API Key (Encrypted at rest)
                </label>
                <input
                  type="password"
                  required
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Currency</label>
                <input
                  type="text"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Price Multiplier (e.g. 3 = 3x)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={priceMultiplier}
                    onChange={(e) => setPriceMultiplier(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Sync Interval (mins)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="1440"
                    value={syncIntervalMinutes}
                    onChange={(e) => setSyncIntervalMinutes(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={autoSyncServices}
                  onChange={(e) => setAutoSyncServices(e.target.checked)}
                />
                Enable Automatic Service Sync (Every 60 mins)
              </label>
              <button
                type="submit"
                className="w-full rounded-xl gradient-primary py-3 text-xs font-bold text-white"
              >
                Save Encrypted Provider
              </button>
            </form>
          </div>
        )}

        {/* Import Modal */}
        {importProvider && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="min-w-0 break-words text-base font-extrabold text-slate-900">
                  Import Services from {importProvider.name}
                </h2>
                <button
                  type="button"
                  onClick={() => setImportProvider(null)}
                  className="shrink-0 p-1 text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div className="min-w-0">
                  <label className="mb-1 block font-bold">
                    Assign Platform Category
                  </label>
                  <select
                    value={importPlatform}
                    onChange={(e) => setImportPlatform(e.target.value)}
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2"
                  >
                    {SUPPORTED_PLATFORMS.map((pl) => (
                      <option key={pl} value={pl}>
                        {pl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold">
                    Retail Markup (%)
                  </label>
                  <input
                    type="number"
                    value={markupPercent}
                    onChange={(e) => setMarkupPercent(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              {loadingRemote ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Fetching services from provider...
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  {remoteServices.map((rs) => {
                    const idStr = String(rs.service);
                    const checked = selectedIds.includes(idStr);
                    return (
                      <label
                        key={idStr}
                        className="flex items-center justify-between px-3 py-2.5 cursor-pointer hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked
                                  ? [...prev, idStr]
                                  : prev.filter((x) => x !== idStr)
                              )
                            }
                          />
                          <div className="truncate">
                            <span className="font-mono font-bold text-slate-500">
                              #{rs.service}
                            </span>{" "}
                            <span className="font-semibold text-slate-900">
                              {rs.name}
                            </span>
                          </div>
                        </div>
                        <span className="font-bold text-indigo-700 shrink-0 ml-2">
                          Rate: {rs.rate}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={runImport}
                className="w-full rounded-xl gradient-primary py-3 text-xs font-bold text-white disabled:opacity-50"
              >
                Import {selectedIds.length} Selected Service(s)
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
