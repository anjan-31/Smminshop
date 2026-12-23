"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  ArrowRight,
  RefreshCw,
  Clock,
  Info,
} from "lucide-react";
import { PlatformBadge, PlatformIcon } from "./PlatformBadge";
import { StatusBadge } from "./StatusBadge";
import { useCurrency } from "./CurrencyProvider";
import { getSlugForPlatform } from "@/lib/platformsSeo";
import { PublicServiceDTO } from "@/lib/catalog";
import {
  formatNumber,
  getServiceDisplayRate,
  isServiceRefillEnabled,
  SUPPORTED_PLATFORMS,
} from "@/lib/utils";

export function ServicesCatalogClient({
  initialServices,
  isDemoFallback,
  activePlatform = "All",
  lockPlatform = false,
  initialQuery = "",
}: {
  initialServices: PublicServiceDTO[];
  isDemoFallback: boolean;
  activePlatform?: string;
  lockPlatform?: boolean;
  initialQuery?: string;
}) {
  const { formatPrice } = useCurrency();
  const [search, setSearch] = useState(initialQuery);
  const [refillOnly, setRefillOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"default" | "price_asc" | "price_desc">("default");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const filtered = useMemo(() => {
    let list = [...initialServices];
    if (activePlatform !== "All") {
      list = list.filter((s) => s.platform === activePlatform);
    }
    if (refillOnly) {
      list = list.filter((s) => s.refillAvailable);
    }
    if (statusFilter !== "all") {
      list = list.filter((s) => s.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          (s.categoryId?.name || "").toLowerCase().includes(q) ||
          String(s.serviceId).includes(q)
      );
    }

    if (sortBy === "price_asc") {
      list.sort((a, b) => a.pricePer1000 - b.pricePer1000);
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => b.pricePer1000 - a.pricePer1000);
    }
    return list;
  }, [initialServices, activePlatform, refillOnly, statusFilter, search, sortBy]);

  return (
    <div>
      {isDemoFallback && (
        <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
          <Info className="h-4 w-4" />
          Showing Sample Catalog (Demo Mode)
        </div>
      )}

      {/* SEO-friendly Platform Navigation Links */}
      {!lockPlatform && (
        <nav aria-label="Platform categories" className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/services"
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              activePlatform === "All"
                ? "gradient-primary text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-200"
            }`}
          >
            All Platforms ({initialServices.length})
          </Link>
          {SUPPORTED_PLATFORMS.map((plat) => {
            const count = initialServices.filter((s) => s.platform === plat).length;
            const slug = getSlugForPlatform(plat);
            const active = activePlatform === plat;
            return (
              <Link
                key={plat}
                href={`/services/${slug}`}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "gradient-primary text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-200"
                }`}
              >
                <span
                  className={
                    active
                      ? "inline-flex items-center justify-center rounded-md bg-white p-0.5"
                      : "inline-flex items-center justify-center"
                  }
                >
                  <PlatformIcon platform={plat} className="w-4 h-4" />
                </span>
                {plat}
                <span className="opacity-70">({count})</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Search & Filters */}
      <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm md:grid-cols-2 lg:grid-cols-12">
        <div className="relative min-w-0 md:col-span-2 lg:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
          <input
            type="search"
            aria-label="Search SMM services"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by service ID, name, or keyword..."
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div className="min-w-0 lg:col-span-3">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="paused">Paused</option>
          </select>
        </div>

        <div className="min-w-0 lg:col-span-2">
          <select
            aria-label="Sort services"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as "default" | "price_asc" | "price_desc");
              setPage(1);
            }}
            className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          >
            <option value="default">Sort: Recommended</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <div className="flex items-center md:col-span-2 lg:col-span-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 w-full justify-center whitespace-nowrap">
            <input
              type="checkbox"
              checked={refillOnly}
              onChange={(e) => {
                setRefillOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <Filter className="h-3.5 w-3.5 text-indigo-600" />
            Refill Only
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-slate-800">
            {initialServices.length === 0
              ? "No services listed right now"
              : "No matching services found"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {initialServices.length === 0
              ? "Custom verified services are being added directly by our team. Check back soon or contact support."
              : "Try clearing your search filter or viewing all platforms."}
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Mobile compact list - all services on one screen, no slide/carousel */}
          <div className="md:hidden">
            {filtered.map((svc) => {
              const rate = getServiceDisplayRate(svc);
              const hasRefill = isServiceRefillEnabled(svc);
              return (
                <div
                  key={svc._id}
                  className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3 last:border-b-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <PlatformBadge platform={svc.platform} />
                      <span className="text-[10px] font-semibold text-slate-400">
                        ID #{svc.serviceId}
                      </span>
                    </div>
                    <StatusBadge status={svc.status} />
                  </div>
                  <div className="font-bold text-slate-900 text-sm break-words">
                    {svc.name}
                  </div>
                  {svc.categoryId?.name && (
                    <div className="text-[11px] text-slate-500">
                      {svc.categoryId.name}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="font-extrabold text-slate-900">
                      {rate.isFixedPackage ? "Package " : "Rate / 1K "}
                      {formatPrice(rate.price)}
                      {rate.isFixedPackage && (
                        <span className="ml-1 text-[10px] font-semibold text-indigo-600">
                          / pkg
                        </span>
                      )}
                    </span>
                    <span>Min–Max: {formatNumber(svc.minQuantity)}–{formatNumber(svc.maxQuantity)}</span>
                    <span>Est. Time: {svc.estimatedDelivery}</span>
                    <span>
                      {hasRefill ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <RefreshCw className="h-3 w-3" />
                          {svc.refillDays || 30}D Refill
                        </span>
                      ) : (
                        <span className="text-slate-500">No Refill</span>
                      )}
                    </span>
                  </div>
                  <Link
                    href={`/dashboard/new-order?serviceId=${svc._id}`}
                    className="mt-1 flex items-center justify-center gap-1.5 rounded-xl gradient-primary px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
                  >
                    Order Now
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 min-w-[220px]">Service</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Service ID</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Rate / 1K</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Min – Max</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Est. Time</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Refill</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered
                  .slice((page - 1) * pageSize, page * pageSize)
                  .map((svc) => {
                  const isOpen = expandedId === svc._id;
                  const rate = getServiceDisplayRate(svc);
                  const hasRefill = isServiceRefillEnabled(svc);
                  return (
                    <tr
                      key={svc._id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-4 max-w-md">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <PlatformBadge platform={svc.platform} />
                          {svc.categoryId?.name && (
                            <span className="text-[11px] font-medium text-slate-600">
                              {svc.categoryId.name}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-slate-900">
                          {svc.name} <span className="text-[11px] text-slate-400 font-normal ml-1">ID #{svc.serviceId}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
                          {svc.description || "Standard automated delivery."}
                        </p>
                        {svc.description && svc.description.length > 90 && (
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={`svc-desc-desktop-${svc._id}`}
                            onClick={() =>
                              setExpandedId(isOpen ? null : svc._id)
                            }
                            className="mt-1 text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            {isOpen ? "Collapse details" : "Full description"}
                          </button>
                        )}
                        {isOpen && (
                          <p id={`svc-desc-desktop-${svc._id}`} className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                            {svc.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap font-mono">
                        #{svc.serviceId}
                      </td>
                      <td className="px-4 py-4 font-extrabold text-slate-900 whitespace-nowrap">
                        {formatPrice(rate.price)}
                        {rate.isFixedPackage && (
                          <span className="ml-1 text-[11px] font-semibold text-indigo-600">
                            / pkg
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatNumber(svc.minQuantity)} –{" "}
                        {formatNumber(svc.maxQuantity)}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-600" />
                          {svc.estimatedDelivery}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {hasRefill ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            <RefreshCw className="h-3 w-3" />
                            {svc.refillDays || 30}D Refill
                          </span>
                        ) : (
                          <span className="text-xs text-slate-600">No Refill</span>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <StatusBadge status={svc.status} />
                      </td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <Link
                          href={`/dashboard/new-order?serviceId=${svc._id}`}
                          className="inline-flex items-center gap-1 rounded-xl gradient-primary px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
                        >
                          Order
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length > pageSize && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs">
              <div className="font-semibold text-slate-600">
                Showing {formatNumber((page - 1) * pageSize + 1)}–
                {formatNumber(Math.min(page * pageSize, filtered.length))} of{" "}
                {formatNumber(filtered.length)} services
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="font-bold text-slate-700">
                  Page {page} / {Math.ceil(filtered.length / pageSize)}
                </span>
                <button
                  type="button"
                  disabled={page >= Math.ceil(filtered.length / pageSize)}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
