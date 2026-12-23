"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Edit2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatInr } from "@/lib/utils";

interface CouponRow {
  _id: string;
  code: string;
  description: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string;
}

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">(
    "percentage"
  );
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderAmount, setMinOrderAmount] = useState("20");
  const [maxUses, setMaxUses] = useState("500");

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDiscountType, setEditDiscountType] = useState<"percentage" | "fixed">(
    "percentage"
  );
  const [editDiscountValue, setEditDiscountValue] = useState("");
  const [editMinOrderAmount, setEditMinOrderAmount] = useState("");
  const [editMaxUses, setEditMaxUses] = useState("");

  const loadCoupons = useCallback(async () => {
    const res = await fetch("/api/admin/coupons", { cache: "no-store" });
    if (res.ok) setCoupons((await res.json()).coupons || []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/coupons", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (active && d) setCoupons(d.coupons || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        description,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount),
        maxUses: Number(maxUses),
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to create coupon", "error");
      return;
    }
    showToast(`Coupon ${code.toUpperCase()} created!`, "success");
    setCode("");
    setDescription("");
    loadCoupons();
  }

  async function toggleCoupon(c: CouponRow) {
    await fetch(`/api/admin/coupons/${c._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    loadCoupons();
  }

  async function deleteCoupon(id: string) {
    if (!confirm("Delete coupon?")) return;
    await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
    loadCoupons();
  }

  function openEditCoupon(c: CouponRow) {
    setEditingId(c._id);
    setEditCode(c.code);
    setEditDescription(c.description);
    setEditDiscountType(c.discountType);
    setEditDiscountValue(String(c.discountValue));
    setEditMinOrderAmount(String(c.minOrderAmount));
    setEditMaxUses(String(c.maxUses));
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function updateCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    const res = await fetch(`/api/admin/coupons/${editingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: editCode,
        description: editDescription,
        discountType: editDiscountType,
        discountValue: Number(editDiscountValue),
        minOrderAmount: Number(editMinOrderAmount),
        maxUses: Number(editMaxUses),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to update coupon", "error");
      return;
    }
    showToast(`Coupon ${editCode.toUpperCase()} updated!`, "success");
    setEditingId(null);
    loadCoupons();
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Coupon & Discount Codes
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create percentage or flat INR promotional coupons for orders.
          </p>
        </div>

        <form
          onSubmit={createCoupon}
          className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
        >
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-bold">Code</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="FESTIVAL15"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs uppercase font-bold"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-bold">Type</label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "percentage" | "fixed")
              }
              className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Flat INR (₹)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Value</label>
            <input
              type="number"
              step="0.01"
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Min Order ₹</label>
            <input
              type="number"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Max Uses</label>
            <input
              type="number"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Coupon
          </button>
        </form>

        {editingId && (
          <form
            onSubmit={updateCoupon}
            className="rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:p-5 shadow-xs grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
          >
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-blue-900">Code</label>
              <input
                type="text"
                required
                value={editCode}
                onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-blue-200 px-3 py-2 text-xs font-bold"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-blue-900">Type</label>
              <select
                value={editDiscountType}
                onChange={(e) =>
                  setEditDiscountType(e.target.value as "percentage" | "fixed")
                }
                className="w-full max-w-full min-w-0 rounded-xl border border-blue-200 px-3 py-2 text-xs"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Flat INR (₹)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-blue-900">Value</label>
              <input
                type="number"
                step="0.01"
                required
                value={editDiscountValue}
                onChange={(e) => setEditDiscountValue(e.target.value)}
                className="w-full rounded-xl border border-blue-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-blue-900">Min Order ₹</label>
              <input
                type="number"
                value={editMinOrderAmount}
                onChange={(e) => setEditMinOrderAmount(e.target.value)}
                className="w-full rounded-xl border border-blue-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-blue-900">Max Uses</label>
              <input
                type="number"
                value={editMaxUses}
                onChange={(e) => setEditMaxUses(e.target.value)}
                className="w-full rounded-xl border border-blue-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="lg:col-span-6 grid grid-cols-2 gap-2">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            </div>
          </form>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Code</th>
                  <th className="px-4 py-3 whitespace-nowrap">Discount</th>
                  <th className="px-4 py-3 whitespace-nowrap">Min Order</th>
                  <th className="px-4 py-3 whitespace-nowrap">Usage</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => (
                  <tr key={c._id}>
                    <td className="px-4 py-3 font-mono font-extrabold text-indigo-700 whitespace-nowrap">
                      {c.code}
                    </td>
                    <td className="px-4 py-3 font-bold whitespace-nowrap">
                      {c.discountType === "percentage"
                        ? `${c.discountValue}%`
                        : formatInr(c.discountValue)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatInr(c.minOrderAmount)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {c.usedCount} / {c.maxUses || "∞"}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditCoupon(c)}
                        className="rounded-lg border border-blue-200 p-1.5 text-blue-600 hover:bg-blue-50"
                        title="Edit"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCoupon(c)}
                        className="ml-2 rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      >
                        <StatusBadge status={c.isActive ? "active" : "disabled"} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCoupon(c._id)}
                        className="ml-2 rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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
