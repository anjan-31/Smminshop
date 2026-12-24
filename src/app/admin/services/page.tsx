"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Sparkles, X, Pause, Play, Star } from "lucide-react";
import { AdminPagination } from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatInr, formatNumber, SUPPORTED_PLATFORMS } from "@/lib/utils";

interface CategoryRow {
  _id: string;
  name: string;
  platform: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

interface ProviderRow {
  _id: string;
  name: string;
}

interface ServiceRow {
  _id: string;
  serviceId: number;
  name: string;
  description: string;
  categoryId?: { _id: string; name: string } | string | null;
  platform: string;
  type: "default" | "custom_comments" | "package" | "drip_feed";
  minQuantity: number;
  maxQuantity: number;
  pricePer1000: number;
  providerRatePer1000: number;
  estimatedDelivery: string;
  refillAvailable: boolean;
  refillDays: number;
  cancelAvailable: boolean;
  status: "active" | "paused" | "disabled";
  providerId?: { _id: string; name: string } | string | null;
  providerServiceId?: string;
  isPopular: boolean;
  comboItems?: Array<{ providerServiceId: string; quantity: number; label?: string }>;
}

export default function AdminServicesPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"services" | "favorites" | "categories">("services");
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [providers, setProviders] = useState<ProviderRow[]>([]);

  const [catModal, setCatModal] = useState<Partial<CategoryRow> | null>(null);
  const [svcModal, setSvcModal] = useState<Partial<ServiceRow> | null>(null);
  const [comboItems, setComboItems] = useState<Array<{ providerServiceId: string; quantity: number; label: string }>>([]);
  const [svcSearch, setSvcSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [svcPage, setSvcPage] = useState(1);
  const svcPageSize = 50;

  const loadAll = useCallback(async () => {
    const [sRes, cRes, pRes] = await Promise.all([
      fetch("/api/admin/services", { cache: "no-store" }),
      fetch("/api/admin/categories", { cache: "no-store" }),
      fetch("/api/admin/providers", { cache: "no-store" }),
    ]);
    if (sRes.ok) setServices((await sRes.json()).services || []);
    if (cRes.ok) setCategories((await cRes.json()).categories || []);
    if (pRes.ok) setProviders((await pRes.json()).providers || []);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/services", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/admin/categories", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/admin/providers", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ]).then(([s, c, p]) => {
      if (!active) return;
      if (s) setServices(s.services || []);
      if (c) setCategories(c.categories || []);
      if (p) setProviders(p.providers || []);
    });
    return () => {
      active = false;
    };
  }, []);

  async function seedCatalog() {
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "seed" }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(data.message || "Default catalog initialized!", "success");
      loadAll();
    } else {
      showToast(data.error || "Failed to initialize catalog", "error");
    }
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catModal) return;
    const isEdit = Boolean(catModal._id);
    const url = isEdit
      ? `/api/admin/categories/${catModal._id}`
      : "/api/admin/categories";
    const res = await fetch(url, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: catModal.name,
        platform: catModal.platform || "Instagram",
        description: catModal.description || "",
        sortOrder: Number(catModal.sortOrder || 0),
        isActive: catModal.isActive ?? true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to save category", "error");
      return;
    }
    showToast("Category saved", "success");
    setCatModal(null);
    loadAll();
  }

  async function deleteCategory(id: string) {
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Cannot delete category", "error");
      return;
    }
    showToast("Category deleted", "success");
    loadAll();
  }

  function addComboItem() {
    setComboItems([...comboItems, { providerServiceId: "", quantity: 1, label: "" }]);
  }

  function updateComboItem(index: number, field: "providerServiceId" | "quantity" | "label", value: string | number) {
    setComboItems(comboItems.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }

  function removeComboItem(index: number) {
    setComboItems(comboItems.filter((_, i) => i !== index));
  }

  async function saveService(e: React.FormEvent) {
    e.preventDefault();
    if (!svcModal) return;
    const isEdit = Boolean(svcModal._id);
    const url = isEdit
      ? `/api/admin/services/${svcModal._id}`
      : "/api/admin/services";

    const catId =
      typeof svcModal.categoryId === "object"
        ? svcModal.categoryId?._id
        : svcModal.categoryId;
    const provId =
      typeof svcModal.providerId === "object"
        ? svcModal.providerId?._id
        : svcModal.providerId;

    const res = await fetch(url, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...svcModal,
        categoryId: catId || categories[0]?._id,
        providerId: provId || null,
        minQuantity: Number(svcModal.minQuantity || 10),
        maxQuantity: Number(svcModal.maxQuantity || 10000),
        pricePer1000: Number(svcModal.pricePer1000 || 10),
        providerRatePer1000: Number(svcModal.providerRatePer1000 || 0),
        refillDays: Number(svcModal.refillDays || 30),
        ...(svcModal.type === "package" ? { comboItems } : { comboItems: [] }),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to save service", "error");
      return;
    }
    showToast("Service saved", "success");
    setSvcModal(null);
    setComboItems([]);
    loadAll();
  }

  async function deleteService(id: string) {
    if (!confirm("Delete this service?")) return;
    const res = await fetch(`/api/admin/services/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || "Unable to delete service", "error");
      return;
    }
    showToast("Service deleted", "success");
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    loadAll();
  }

  async function quickToggleStatus(s: ServiceRow) {
    const nextStatus = s.status === "active" ? "paused" : "active";
    const res = await fetch(`/api/admin/services/${s._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      showToast("Unable to update service status", "error");
      return;
    }
    showToast(`Service #${s.serviceId} set to ${nextStatus}`, "success");
    loadAll();
  }

  function guessPlatformFromName(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes("youtube") || lower.includes("yt ")) return "YouTube";
    if (lower.includes("telegram") || lower.includes("tg ")) return "Telegram";
    if (lower.includes("facebook") || lower.includes("fb ")) return "Facebook";
    if (lower.includes("tiktok")) return "TikTok";
    if (lower.includes("twitter") || lower.includes("tweet")) return "Twitter";
    if (lower.includes("whatsapp")) return "WhatsApp";
    if (lower.includes("spotify")) return "Spotify";
    if (lower.includes("combo")) return "Combo Offer";
    return "Instagram";
  }

  async function quickToggleFav(s: ServiceRow) {
    const isBest = s.platform === "Best Service";
    const nextPlatform = isBest ? guessPlatformFromName(s.name) : "Best Service";
    const targetCategory = categories.find(
      (c) => c.platform === nextPlatform && c.isActive
    );
    const payload: Record<string, unknown> = {
      platform: nextPlatform,
      isPopular: !isBest,
      ...(targetCategory ? { categoryId: targetCategory._id } : {}),
    };

    const res = await fetch(`/api/admin/services/${s._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      showToast("Unable to update Best Service status", "error");
      return;
    }
    const displayId = s.providerServiceId || s.serviceId;
    showToast(
      !isBest
        ? `Service #${displayId} added to Best Service!`
        : `Service #${displayId} moved back to ${nextPlatform}`,
      "success"
    );
    loadAll();
  }

  async function runBulkAction(
    action: "set_status" | "delete" | "adjust_price",
    extra?: { status?: "active" | "paused" | "disabled"; percentDelta?: number }
  ) {
    if (selectedIds.length === 0) return;
    if (
      action === "delete" &&
      !confirm(`Permanently delete ${selectedIds.length} selected service(s)?`)
    ) {
      return;
    }
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/services/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids: selectedIds, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Bulk update failed", "error");
        return;
      }
      showToast(data.message || "Updated!", "success");
      setSelectedIds([]);
      loadAll();
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Services & Categories
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage pricing, min/max quantities, refill flags, and external
              provider service ID mappings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={seedCatalog}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              <Sparkles className="h-4 w-4" />
              Initialize Platform Categories
            </button>
            <button
              type="button"
              onClick={() =>
                tab === "services"
                  ? setSvcModal({
                      platform: "Instagram",
                      categoryId: categories[0]?._id,
                      minQuantity: 50,
                      maxQuantity: 100000,
                      pricePer1000: 49,
                      estimatedDelivery: "1–3 Hours",
                      refillAvailable: true,
                      refillDays: 30,
                      cancelAvailable: true,
                      status: "active",
                      isPopular: false,
                      comboItems: [],
                    })
                  : setCatModal({
                      platform: "Instagram",
                      isActive: true,
                      sortOrder: 0,
                    })
              }
              className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              {tab === "services" ? "Add Service" : "Add Category"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("services");
              setSvcPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "services"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Services ({services.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("favorites");
              setPlatformFilter("All");
              setSvcPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "favorites"
                ? "bg-amber-500 text-white shadow-sm"
                : "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                tab === "favorites" ? "fill-white" : "fill-amber-400 text-amber-500"
              }`}
            />
            Favorites ({services.filter((s) => s.platform === "Best Service").length})
          </button>
          <button
            type="button"
            onClick={() => setTab("categories")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "categories"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>

        {tab === "services" || tab === "favorites" ? (
          (() => {
            const q = svcSearch.trim().toLowerCase();
            const cleanQ = q.replace(/^#/, "");
            const baseList =
              tab === "favorites"
                ? services.filter((s) => s.platform === "Best Service")
                : services;
            const filteredSvcs = baseList.filter((s) => {
              if (
                tab !== "favorites" &&
                platformFilter !== "All" &&
                s.platform !== platformFilter
              ) {
                return false;
              }
              if (statusFilter !== "All" && s.status !== statusFilter) {
                return false;
              }
              if (!q) return true;
              const provName =
                typeof s.providerId === "object" && s.providerId?.name
                  ? s.providerId.name.toLowerCase()
                  : "";
              const provSvcId = String(s.providerServiceId || "").toLowerCase();
              return (
                s.name.toLowerCase().includes(q) ||
                s.platform.toLowerCase().includes(q) ||
                String(s.serviceId).includes(cleanQ) ||
                (provSvcId && provSvcId.includes(cleanQ)) ||
                (provName && provName.includes(q))
              );
            });
            const pageItems = filteredSvcs.slice(
              (svcPage - 1) * svcPageSize,
              svcPage * svcPageSize
            );
            const allVisibleSelected =
              pageItems.length > 0 &&
              pageItems.every((s) => selectedIds.includes(s._id));

            return (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={svcSearch}
                    onChange={(e) => {
                      setSvcSearch(e.target.value);
                      setSvcPage(1);
                    }}
                    placeholder="Search by service ID, provider ID, name, or platform..."
                    className="w-full sm:flex-1 sm:min-w-[220px] max-w-md rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500"
                  />
                  {tab !== "favorites" && (
                  <select
                    value={platformFilter}
                    onChange={(e) => {
                      setPlatformFilter(e.target.value);
                      setSvcPage(1);
                    }}
                    className="w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                  >
                    <option value="All">All Platforms</option>
                    {SUPPORTED_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  )}
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setSvcPage(1);
                    }}
                    className="w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                  >
                    <option value="All">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>

                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs">
                    <span className="font-extrabold text-indigo-900">
                      {selectedIds.length} service(s) selected
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() =>
                          runBulkAction("set_status", { status: "active" })
                        }
                        className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                      >
                        Activate
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() =>
                          runBulkAction("set_status", { status: "paused" })
                        }
                        className="rounded-lg bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
                      >
                        Pause
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => {
                          const pct = prompt(
                            "Enter percentage price change (e.g. 10 for +10%, -15 for -15%):",
                            "10"
                          );
                          if (pct === null) return;
                          const num = Number(pct);
                          if (!Number.isFinite(num) || num < -90 || num > 500) {
                            showToast("Enter a valid % between -90 and 500", "error");
                            return;
                          }
                          runBulkAction("adjust_price", { percentDelta: num });
                        }}
                        className="rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white hover:bg-indigo-700"
                      >
                        Adjust Price %
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => runBulkAction("delete")}
                        className="rounded-lg bg-rose-600 px-3 py-1 font-bold text-white hover:bg-rose-700"
                      >
                        Delete Selected
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-bold text-slate-700"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}

                {/* Mobile single-screen list - all filtered services, no slide/pagination */}
                <div className="md:hidden space-y-3">
                  {filteredSvcs.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                      {services.length === 0
                        ? 'No services added yet. Click "Add Service" or sync from External Providers.'
                        : "No matching services found."}
                    </div>
                  ) : (
                    filteredSvcs.map((s) => {
                      const isEditing = svcModal?._id === s._id;
                      return (
                        <div
                          key={s._id}
                          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-bold text-slate-500">
                                #{s.providerServiceId || s.serviceId}
                              </span>
                              <PlatformBadge platform={s.platform} />
                            </div>
                            <StatusBadge status={s.status} />
                          </div>
                          <div className="mt-2 break-words font-bold text-slate-900 text-sm">
                            {s.name}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-400">
                            Min {formatNumber(s.minQuantity)} – Max{" "}
                            {formatNumber(s.maxQuantity)}
                          </div>
                          <div className="mt-1 text-xs text-slate-600">
                            Provider:{" "}
                            {typeof s.providerId === "object" &&
                            s.providerId?.name
                              ? `${s.providerId.name} (#${s.providerServiceId || "—"})`
                              : "Direct / Manual"}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span className="font-extrabold text-slate-900">
                              {formatInr(s.pricePer1000)} / 1K
                            </span>
                            <span>
                              Refill:{" "}
                              {s.refillAvailable
                                ? `${s.refillDays || 30}D`
                                : "No"}
                            </span>
                            <span>
                              Cancel: {s.cancelAvailable ? "Yes" : "No"}
                            </span>
                            <span>Popular: {s.isPopular ? "Yes" : "No"}</span>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => quickToggleFav(s)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                                s.platform === "Best Service"
                                  ? "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  : "border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                              }`}
                            >
                              <Star
                                className={`h-3 w-3 ${
                                  s.platform === "Best Service"
                                    ? "fill-amber-400 text-amber-500"
                                    : ""
                                }`}
                              />
                              {s.platform === "Best Service" ? "Best" : "Fav"}
                            </button>
                            <button
                              type="button"
                              onClick={() => quickToggleStatus(s)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                                s.status === "active"
                                  ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              }`}
                            >
                              {s.status === "active" ? (
                                <Pause className="h-3 w-3" />
                              ) : (
                                <Play className="h-3 w-3" />
                              )}
                              {s.status === "active" ? "Pause" : "Activate"}
                            </button>
                            <button
                              type="button"
                                onClick={() =>
                                  setSvcModal({ ...s, comboItems: s.comboItems || [] })
                                }
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                                isEditing
                                  ? "border-blue-200 bg-blue-50 text-blue-700"
                                  : "border-slate-200 text-slate-600 hover:bg-slate-100"
                              }`}
                            >
                              <Edit2 className="h-3 w-3" />
                              {isEditing ? "Editing" : "Edit"}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteService(s._id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop table */}
                <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-3 w-8">
                            <input
                              type="checkbox"
                              checked={allVisibleSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  const merged = new Set([
                                    ...selectedIds,
                                    ...pageItems.map((p) => p._id),
                                  ]);
                                  setSelectedIds([...merged]);
                                } else {
                                  const pageSet = new Set(
                                    pageItems.map((p) => p._id)
                                  );
                                  setSelectedIds((prev) =>
                                    prev.filter((id) => !pageSet.has(id))
                                  );
                                }
                              }}
                              aria-label="Select all visible services"
                            />
                          </th>
                          <th className="px-4 py-3">ID</th>
                          <th className="px-4 py-3">Service</th>
                          <th className="px-4 py-3">Rate / 1K</th>
                          <th className="px-4 py-3">Provider Map</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pageItems.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="px-4 py-10 text-center text-sm text-slate-500"
                            >
                              {services.length === 0
                                ? 'No services added yet. Click "Add Service" or sync from External Providers.'
                                : "No matching services found."}
                            </td>
                          </tr>
                        ) : (
                          pageItems.map((s) => (
                            <tr key={s._id} className="hover:bg-slate-50/70">
                              <td className="px-3 py-3">
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(s._id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedIds((prev) => [...prev, s._id]);
                                    } else {
                                      setSelectedIds((prev) =>
                                        prev.filter((x) => x !== s._id)
                                      );
                                    }
                                  }}
                                  aria-label={`Select service ${s.serviceId}`}
                                />
                              </td>
                              <td className="px-4 py-3 font-mono font-bold text-slate-500">
                                #{s.providerServiceId || s.serviceId}
                              </td>
                              <td className="px-4 py-3 max-w-sm">
                                <PlatformBadge platform={s.platform} />
                                <div className="mt-1 break-words font-bold text-slate-900">
                                  {s.name}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  Min {s.minQuantity} – Max {s.maxQuantity}
                                </div>
                              </td>
                              <td className="px-4 py-3 font-extrabold text-slate-900">
                                {formatInr(s.pricePer1000)}
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {typeof s.providerId === "object" &&
                                s.providerId?.name
                                  ? `${s.providerId.name} (#${s.providerServiceId || "—"})`
                                  : "Direct / Manual"}
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge status={s.status} />
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => quickToggleFav(s)}
                                    title={
                                      s.platform === "Best Service"
                                        ? "Remove from Best Service"
                                        : "Add to Best Service"
                                    }
                                    className={`rounded-lg border p-1.5 transition ${
                                      s.platform === "Best Service"
                                        ? "border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100"
                                        : "border-slate-200 text-slate-400 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-500"
                                    }`}
                                  >
                                    <Star
                                      className={`h-3.5 w-3.5 ${
                                        s.platform === "Best Service"
                                          ? "fill-amber-400 text-amber-500"
                                          : ""
                                      }`}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => quickToggleStatus(s)}
                                    title={
                                      s.status === "active"
                                        ? "Pause service"
                                        : "Activate service"
                                    }
                                    className={`rounded-lg border p-1.5 ${
                                      s.status === "active"
                                        ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                        : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                    }`}
                                  >
                                    {s.status === "active" ? (
                                      <Pause className="h-3.5 w-3.5" />
                                    ) : (
                                      <Play className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                  onClick={() =>
                                    setSvcModal({ ...s, comboItems: s.comboItems || [] })
                                  }
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                                  title="Edit service"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteService(s._id)}
                                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                                    title="Delete service"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  <AdminPagination
                    page={svcPage}
                    pages={Math.max(1, Math.ceil(filteredSvcs.length / svcPageSize))}
                    total={filteredSvcs.length}
                    label="services"
                    onPageChange={setSvcPage}
                  />
                </div>
              </div>
            );
          })()
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Category Name</th>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Active</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((c) => (
                    <tr key={c._id}>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {c.name}
                      </td>
                      <td className="px-4 py-3">
                        <PlatformBadge platform={c.platform} />
                      </td>
                      <td className="px-4 py-3">{c.sortOrder}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.isActive ? "active" : "disabled"} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCatModal(c)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCategory(c._id)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Category Modal */}
        {catModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
            <form
              onSubmit={saveCategory}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">
                  {catModal._id ? "Edit Category" : "New Category"}
                </h2>
                <button
                  type="button"
                  onClick={() => setCatModal(null)}
                  className="shrink-0 p-1 text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Name</label>
                <input
                  type="text"
                  required
                  value={catModal.name || ""}
                  onChange={(e) =>
                    setCatModal((p) => ({ ...p, name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Platform</label>
                <select
                  value={catModal.platform || "Instagram"}
                  onChange={(e) =>
                    setCatModal((p) => ({ ...p, platform: e.target.value }))
                  }
                  className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {SUPPORTED_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={catModal.description || ""}
                  onChange={(e) =>
                    setCatModal((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={catModal.isActive ?? true}
                  onChange={(e) =>
                    setCatModal((p) => ({ ...p, isActive: e.target.checked }))
                  }
                />
                Category Active
              </label>
              <button
                type="submit"
                className="w-full rounded-xl gradient-primary py-2.5 text-xs font-bold text-white"
              >
                Save Category
              </button>
            </form>
          </div>
        )}

        {/* Service Modal */}
        {svcModal && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/50 p-3 sm:p-4 overflow-y-auto">
            <form
              onSubmit={saveService}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4 my-0"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  {svcModal._id ? "Edit Service" : "Add Service"}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSvcModal(null);
                    setComboItems([]);
                  }}
                  className="shrink-0 p-1 text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                <div className="min-w-0 sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold">
                    Service Name
                  </label>
                  <input
                    type="text"
                    required
                    value={svcModal.name || ""}
                    onChange={(e) =>
                      setSvcModal((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">Platform</label>
                  <select
                    value={svcModal.platform || "Instagram"}
                    onChange={(e) =>
                      setSvcModal((p) => ({ ...p, platform: e.target.value }))
                    }
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {SUPPORTED_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">Category</label>
                  <select
                    value={
                      typeof svcModal.categoryId === "object"
                        ? svcModal.categoryId?._id
                        : svcModal.categoryId || ""
                    }
                    onChange={(e) =>
                      setSvcModal((p) => ({ ...p, categoryId: e.target.value }))
                    }
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">Service Type</label>
                  <select
                    value={svcModal.type || "default"}
                    onChange={(e) => {
                      const nextType = e.target.value as ServiceRow["type"];
                      setSvcModal((p) => ({
                        ...p,
                        type: nextType,
                        ...(nextType !== "package" ? { comboItems: [] } : {}),
                      }));
                      if (nextType !== "package") setComboItems([]);
                    }}
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <option value="default">Default Service</option>
                    <option value="package">Combo / Package (Multiple Legs)</option>
                    <option value="custom_comments">Custom Comments</option>
                    <option value="drip_feed">Drip Feed</option>
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">
                    Price per 1000 (INR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={svcModal.pricePer1000 ?? 49}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        pricePer1000: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">
                    Est. Delivery
                  </label>
                  <input
                    type="text"
                    value={svcModal.estimatedDelivery || ""}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        estimatedDelivery: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">Min Qty</label>
                  <input
                    type="number"
                    required
                    value={svcModal.minQuantity ?? 50}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        minQuantity: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">Max Qty</label>
                  <input
                    type="number"
                    required
                    value={svcModal.maxQuantity ?? 100000}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        maxQuantity: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">
                    External Provider (Optional)
                  </label>
                  <select
                    value={
                      typeof svcModal.providerId === "object"
                        ? svcModal.providerId?._id
                        : svcModal.providerId || ""
                    }
                    onChange={(e) =>
                      setSvcModal((p) => ({ ...p, providerId: e.target.value }))
                    }
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">None (Manual Fulfillment)</option>
                    {providers.map((pr) => (
                      <option key={pr._id} value={pr._id}>
                        {pr.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">
                    Provider Service ID
                  </label>
                  <input
                    type="text"
                    value={svcModal.providerServiceId || ""}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        providerServiceId: e.target.value,
                      }))
                    }
                    placeholder="e.g. 4821"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="min-w-0 sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold">
                    Combo Service Items (Multiple Legs)
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Add one or more service legs for this combo/package. Each leg
                    references an external provider service ID with its quantity
                    and label.
                  </p>
                  <div className="space-y-2">
                    {comboItems.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap items-center gap-2 sm:flex-nowrap"
                      >
                        <div className="flex-1 min-w-0">
                          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                            Provider Service ID
                          </label>
                          <input
                            type="text"
                            value={item.providerServiceId}
                            onChange={(e) =>
                              updateComboItem(i, "providerServiceId", e.target.value)
                            }
                            placeholder="e.g. 5890"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="flex-1 min-w-0 sm:w-auto">
                          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                            Quantity
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              updateComboItem(i, "quantity", Number(e.target.value) || 1)
                            }
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="flex-1 min-w-0 sm:w-auto">
                          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                            Label
                          </label>
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) => updateComboItem(i, "label", e.target.value)}
                            placeholder="e.g. 5K Views"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeComboItem(i)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                          title="Remove leg"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addComboItem}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Plus className="h-3 w-3" />
                      Add Service Leg
                    </button>
                    {comboItems.length === 0 && (
                      <p className="text-[11px] text-slate-400 italic mt-2">
                        No legs added — this will be a single-service package.
                      </p>
                    )}
                  </div>
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">Status</label>
                  <select
                    value={svcModal.status || "active"}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        status: e.target.value as ServiceRow["status"],
                      }))
                    }
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={svcModal.description || ""}
                  onChange={(e) =>
                    setSvcModal((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-bold">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={svcModal.refillAvailable ?? false}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        refillAvailable: e.target.checked,
                      }))
                    }
                  />
                  Refill Available
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={svcModal.cancelAvailable ?? false}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        cancelAvailable: e.target.checked,
                      }))
                    }
                  />
                  Cancel Available
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={svcModal.isPopular ?? false}
                    onChange={(e) =>
                      setSvcModal((p) => ({
                        ...p,
                        isPopular: e.target.checked,
                      }))
                    }
                  />
                  Featured Popular
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl gradient-primary py-3 text-xs font-bold text-white"
              >
                Save Service
              </button>
            </form>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
