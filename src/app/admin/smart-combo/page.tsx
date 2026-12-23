"use client";

import { useCallback, useEffect, useState } from "react";
import { Save, Sparkles, Sliders, KeyRound, History, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { SmartComboWidget } from "@/components/SmartComboWidget";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime, formatInr, formatNumber } from "@/lib/utils";

interface SmartComboConfigState {
  smartComboEnabled: boolean;
  smartComboSourceServiceId: number;
  smartComboViewsServiceId: number;
  smartComboLikesServiceId: number;
  smartComboViewsBoostPercent: number;
  smartComboLikesBoostPercent: number;
  smartComboLikesToViewsRatioPercent: number;
  smartComboLegs: Array<{ label: string; serviceId: number; type: string }>;
  smartComboApiProvider:
    | "auto"
    | "rapidapi_ig_scraper"
    | "apify"
    | "meta_business_discovery"
    | "manual";
  smartComboRapidApiHost: string;
  smartComboApifyActorId: string;
  hasSmartComboApiKey: boolean;
}

interface ServiceChoice {
  serviceId: number;
  name: string;
  minQuantity?: number;
  pricePer1000?: number;
}

interface RecentDispatchRow {
  _id: string;
  orderNumber: number;
  orderCode: string;
  serviceName: string;
  publicServiceId: number;
  link: string;
  quantity: number;
  totalPrice: number;
  status: string;
  providerOrderId?: string;
  providerSyncError?: string;
  createdAt: string;
}

export default function AdminSmartComboPage() {
  const { showToast } = useToast();
  const [config, setConfig] = useState<SmartComboConfigState | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [comboOptions, setComboOptions] = useState<ServiceChoice[]>([]);
  const [igOptions, setIgOptions] = useState<ServiceChoice[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentDispatchRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const fetchLatestData = useCallback(async () => {
    const res = await fetch("/api/admin/smart-combo", { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  }, []);

  const loadData = useCallback(async () => {
    try {
      const data = await fetchLatestData();
      if (!data) return;
      setConfig(data.config || null);
      setComboOptions(data.comboOptions || []);
      setIgOptions(data.igServiceOptions || []);
      setRecentOrders(data.recentAdminOrders || []);
    } catch {
      // ignore transient error
    }
  }, [fetchLatestData]);

  useEffect(() => {
    let active = true;
    fetchLatestData()
      .then((data) => {
        if (!active || !data) return;
        setConfig(data.config || null);
        setComboOptions(data.comboOptions || []);
        setIgOptions(data.igServiceOptions || []);
        setRecentOrders(data.recentAdminOrders || []);
      })
      .catch(() => {
        // ignore transient error
      });
    return () => {
      active = false;
    };
  }, [fetchLatestData]);

  function handleAddLeg() {
    if (!config) return;
    setConfig({
      ...config,
      smartComboLegs: [
        ...(config.smartComboLegs ?? []),
        { label: "", serviceId: 0, type: "other" },
      ],
    });
  }

  function handleRemoveLeg(index: number) {
    if (!config) return;
    setConfig({
      ...config,
      smartComboLegs: config.smartComboLegs.filter((_, i) => i !== index),
    });
  }

  function handleUpdateLegField(
    index: number,
    field: "label" | "serviceId" | "type",
    value: string | number
  ) {
    if (!config) return;
    const next = [...config.smartComboLegs];
    next[index] = { ...next[index], [field]: value };
    setConfig({ ...config, smartComboLegs: next });
  }

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/smart-combo", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...config,
          ...(apiKeyInput.trim() ? { smartComboApiKey: apiKeyInput.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save Smart Combo settings", "error");
        return;
      }
      setApiKeyInput("");
      setRefreshTick((t) => t + 1);
      await loadData();
      showToast(data.message || "Smart Combo settings saved!", "success");
    } catch {
      showToast("Network error saving settings.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-extrabold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Profile-Matched Combo Booster
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              Smart Instagram Combo Orders &amp; Rules
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Analyze any Instagram Reel, Post, or Profile link, automatically
              calculate natural Views &amp; Likes using your Combo Offer
              provider services, and dispatch directly or via user wallets.
            </p>
          </div>
        </div>

        {/* Interactive Admin Analyzer + Dispatcher */}
        <SmartComboWidget
          mode="admin"
          refreshTrigger={refreshTick}
          onOrderCompleted={loadData}
        />

        {/* Configuration & Auto-Analyzer API Settings */}
        {config && (
          <form
            onSubmit={saveConfig}
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-indigo-600" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Combo Service Mapping, Boost Rules &amp; Instagram Data API
                  </h2>
                  <p className="text-xs text-slate-500">
                    Controls both Admin Smart Combo and the Customer New Order
                    Smart Auto-Combo tab.
                  </p>
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Smart Combo Settings"}
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={config.smartComboEnabled}
                onChange={(e) =>
                  setConfig({ ...config, smartComboEnabled: e.target.checked })
                }
              />
              Enable Smart Auto-Combo for Normal Users (/dashboard/new-order)
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Source Combo Service
                </label>
                <select
                  value={config.smartComboSourceServiceId}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      smartComboSourceServiceId: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {comboOptions.length === 0 ? (
                    <option value={6290}>#6290 - Combo Offer</option>
                  ) : (
                    comboOptions.map((c) => (
                      <option key={c.serviceId} value={c.serviceId}>
                        #{c.serviceId} — {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Views Leg Service ID
                </label>
                <select
                  value={config.smartComboViewsServiceId}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      smartComboViewsServiceId: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {igOptions.map((s) => (
                    <option key={s.serviceId} value={s.serviceId}>
                      #{s.serviceId} — {s.name.slice(0, 48)} (
                      {formatInr(s.pricePer1000 || 0)}/1K)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Likes Leg Service ID
                </label>
                <select
                  value={config.smartComboLikesServiceId}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      smartComboLikesServiceId: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {igOptions.map((s) => (
                    <option key={s.serviceId} value={s.serviceId}>
                      #{s.serviceId} — {s.name.slice(0, 48)} (
                      {formatInr(s.pricePer1000 || 0)}/1K)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Multiple Combo Legs - add many service IDs with Views/Likes labels */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <Sliders className="h-4 w-4 text-indigo-600" />
                <span>Combo Service Legs (multiple service IDs)</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Add one or more service legs. Each leg has a clear type (Views /
                Likes / Followers / Comments / Other) and a Service ID. The
                Smart Combo order will use these legs in place of the single
                Views/Likes fields above when legs are present.
              </p>
              <div className="space-y-2">
                {(config.smartComboLegs || []).map((leg, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-200 bg-white p-3 flex flex-wrap items-center gap-2 sm:flex-nowrap"
                  >
                    <div className="flex-1 min-w-0">
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        Leg {i + 1}
                      </label>
                      <select
                        value={leg.type}
                        onChange={(e) =>
                          handleUpdateLegField(i, "type", e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                      >
                        <option value="views">Views</option>
                        <option value="likes">Likes</option>
                        <option value="followers">Followers</option>
                        <option value="comments">Comments</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        Service ID
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={leg.serviceId}
                        onChange={(e) =>
                          handleUpdateLegField(i, "serviceId", Number(e.target.value) || 0)
                        }
                        placeholder="e.g. 6281"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        Label
                      </label>
                      <input
                        type="text"
                        value={leg.label}
                        onChange={(e) =>
                          handleUpdateLegField(i, "label", e.target.value)
                        }
                        placeholder="e.g. Instagram Likes"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveLeg(i)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                      title="Remove leg"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleAddLeg}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  <Plus className="h-3 w-3" />
                  Add Service Leg
                </button>
              </div>
              {config.smartComboLegs.length === 0 && (
                <p className="text-[11px] text-slate-400 italic mt-1">
                  No legs configured — uses the single Views / Likes Service ID
                  fields above.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Views Boost % (e.g. 10 → 100 becomes 110)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  step="1"
                  value={config.smartComboViewsBoostPercent}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      smartComboViewsBoostPercent: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Likes Boost % (when profile avg likes known)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  step="1"
                  value={config.smartComboLikesBoostPercent}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      smartComboLikesBoostPercent: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Fallback Likes Ratio % of Views
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  step="1"
                  value={config.smartComboLikesToViewsRatioPercent}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      smartComboLikesToViewsRatioPercent: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <KeyRound className="h-4 w-4 text-indigo-600" />
                Instagram Public Link Analyzer API (Option 1A — Encrypted + Manual Fallback)
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Analyzer Source Mode
                  </label>
                  <select
                    value={config.smartComboApiProvider}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        smartComboApiProvider: e.target
                          .value as SmartComboConfigState["smartComboApiProvider"],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <option value="auto">
                      Auto (3rd-Party Key → Meta Discovery → Manual Fallback)
                    </option>
                    <option value="rapidapi_ig_scraper">
                      RapidAPI Instagram Scraper
                    </option>
                    <option value="apify">Apify Instagram Scraper Actor</option>
                    <option value="meta_business_discovery">
                      Meta Business Discovery (Business/Creator only)
                    </option>
                    <option value="manual">Manual Estimation Only</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    3rd-Party API Key / Token (leave blank to keep saved)
                  </label>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={
                      config.hasSmartComboApiKey
                        ? "•••••••• (Configured)"
                        : "Paste RapidAPI Key or Apify Token"
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    RapidAPI Host (when using RapidAPI)
                  </label>
                  <input
                    type="text"
                    value={config.smartComboRapidApiHost}
                    onChange={(e) =>
                      setConfig({ ...config, smartComboRapidApiHost: e.target.value })
                    }
                    placeholder="instagram-scraper-api2.p.rapidapi.com"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Apify Actor ID (when using Apify)
                  </label>
                  <input
                    type="text"
                    value={config.smartComboApifyActorId}
                    onChange={(e) =>
                      setConfig({ ...config, smartComboApifyActorId: e.target.value })
                    }
                    placeholder="apify~instagram-scraper"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Recent Admin Smart Combo Dispatches */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <History className="h-4 w-4 text-indigo-600" />
            Recent Admin Direct Smart Combo Orders
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-xs text-slate-500">
              No direct Admin Smart Combo orders dispatched yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Order</th>
                    <th className="py-2 pr-3">Service</th>
                    <th className="py-2 pr-3">Target Link</th>
                    <th className="py-2 pr-3">Qty</th>
                    <th className="py-2 pr-3">Provider ID</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((ord) => (
                    <tr key={ord._id}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">
                        #{ord.orderNumber}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700 max-w-[200px] truncate">
                        {ord.serviceName}
                      </td>
                      <td className="py-2.5 pr-3 text-indigo-600 max-w-[200px] truncate">
                        {ord.link}
                      </td>
                      <td className="py-2.5 pr-3 font-bold">
                        {formatNumber(ord.quantity)}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {ord.providerOrderId ? `#${ord.providerOrderId}` : "—"}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={ord.status} />
                        {ord.providerSyncError && (
                          <div className="mt-1 text-[10px] text-rose-600">
                            {ord.providerSyncError}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 text-slate-500 whitespace-nowrap">
                        {formatDateTime(ord.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
