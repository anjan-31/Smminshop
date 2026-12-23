"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Wallet,
  Ban,
  CheckCircle,
  X,
  UserPlus,
  Eye,
  Trash2,
  KeyRound,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { AdminPagination } from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { UserAvatar } from "@/components/UserAvatar";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime, formatInr, formatNumber } from "@/lib/utils";

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  phoneVerified?: boolean;
  avatarUrl?: string;
  role: "user" | "admin";
  isVerified: boolean;
  isBlocked: boolean;
  blockReason?: string;
  referralCode?: string;
  instagramFollowBonusClaimed?: boolean;
  youtubeSubscribeBonusClaimed?: boolean;
  walletBalance: number;
  totalDeposited: number;
  orderCount: number;
  totalSpent: number;
  createdAt: string;
}

interface UsersSummary {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalWalletBalance: number;
}

interface UserInspectorPayload {
  user: AdminUserRow & { lastLoginAt?: string; instagramFollowHandle?: string };
  wallet: {
    balance: number;
    totalDeposited: number;
    totalSpent: number;
    totalRefunded: number;
  };
  orders: {
    _id: string;
    orderNumber: number;
    serviceName: string;
    platform?: string;
    quantity?: number;
    link?: string;
    totalPrice: number;
    status: string;
    createdAt: string;
  }[];
  transactions: {
    _id: string;
    transactionId: string;
    type: string;
    amount: number;
    description: string;
    status: string;
    createdAt: string;
  }[];
  apiKeys: {
    _id: string;
    name: string;
    keyPrefix: string;
    usageCount: number;
    isActive: boolean;
    lastUsedAt?: string;
  }[];
  instagramClaim?: {
    status: string;
    baselineFollowers: number;
    verifiedFollowers?: number;
    rewardAmountInr: number;
  } | null;
}

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [summary, setSummary] = useState<UsersSummary>({
    totalUsers: 0,
    activeUsers: 0,
    blockedUsers: 0,
    totalWalletBalance: 0,
  });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [walletUser, setWalletUser] = useState<AdminUserRow | null>(null);
  const [walletAction, setWalletAction] = useState<"credit" | "debit">("credit");
  const [walletAmount, setWalletAmount] = useState("");
  const [walletReason, setWalletReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"user" | "admin">("user");
  const [newBalance, setNewBalance] = useState("0");

  const [inspectData, setInspectData] = useState<UserInspectorPayload | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmailVerified, setEditEmailVerified] = useState(false);
  const [editPhoneVerified, setEditPhoneVerified] = useState(false);
  const [editNewPassword, setEditNewPassword] = useState("");
  const [savingUser, setSavingUser] = useState(false);

  const loadUsers = useCallback(async () => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("q", search.trim());
    if (statusFilter !== "all") p.set("status", statusFilter);
    p.set("page", String(page));

    const res = await fetch(`/api/admin/users?${p.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
      if (data.summary) setSummary(data.summary);
      if (data.pagination) setPagination(data.pagination);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    let active = true;
    const p = new URLSearchParams();
    if (search.trim()) p.set("q", search.trim());
    if (statusFilter !== "all") p.set("status", statusFilter);
    p.set("page", String(page));

    fetch(`/api/admin/users?${p.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setUsers(d.users || []);
        if (d.summary) setSummary(d.summary);
        if (d.pagination) setPagination(d.pagination);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter, page]);

  async function openInspector(userId: string) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      showToast("Could not load user details", "error");
      return;
    }
    const data: UserInspectorPayload = await res.json();
    setInspectData(data);
    setEditName(data.user.name || "");
    setEditPhone(data.user.phone || "");
    setEditEmailVerified(Boolean(data.user.isVerified));
    setEditPhoneVerified(Boolean(data.user.phoneVerified));
    setEditNewPassword("");
  }

  async function saveInspectedUser(e: React.FormEvent) {
    e.preventDefault();
    if (!inspectData) return;
    setSavingUser(true);
    try {
      const res = await fetch(`/api/admin/users/${inspectData.user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          phone: editPhone,
          isVerified: editEmailVerified,
          phoneVerified: editPhoneVerified,
          ...(editNewPassword ? { newPassword: editNewPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to update user", "error");
        return;
      }
      showToast("User profile updated!", "success");
      setEditNewPassword("");
      await openInspector(inspectData.user._id);
      loadUsers();
    } finally {
      setSavingUser(false);
    }
  }

  async function securityAction(
    userId: string,
    payload: { revokeSessions?: boolean; revokeApiKeyId?: string }
  ) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Action failed", "error");
      return;
    }
    showToast(
      payload.revokeApiKeyId ? "API key revoked" : "Active sessions revoked",
      "success"
    );
    openInspector(userId);
  }

  async function toggleBlock(u: AdminUserRow) {
    const reason = !u.isBlocked
      ? prompt("Optional reason for blocking user:", "Policy violation") ||
        "Blocked by administrator"
      : "";
    const res = await fetch(`/api/admin/users/${u._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBlocked: !u.isBlocked, blockReason: reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to update user", "error");
      return;
    }
    showToast(
      !u.isBlocked ? `${u.email} blocked.` : `${u.email} unblocked.`,
      "success"
    );
    loadUsers();
  }

  async function toggleRole(u: AdminUserRow) {
    const nextRole = u.role === "admin" ? "user" : "admin";
    if (!confirm(`Change ${u.email} role to ${nextRole}?`)) return;
    const res = await fetch(`/api/admin/users/${u._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to update role", "error");
      return;
    }
    showToast(`Role changed to ${nextRole}`, "success");
    loadUsers();
  }

  async function deleteUser(u: AdminUserRow) {
    if (
      !confirm(
        `Delete user ${u.email}? Their wallet and sessions will be permanently removed.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/users/${u._id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to delete user", "error");
      return;
    }
    showToast(data.message || "User deleted", "success");
    if (inspectData?.user._id === u._id) setInspectData(null);
    loadUsers();
  }

  async function handleWalletAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!walletUser) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${walletUser._id}/wallet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: walletAction,
          amount: Number(walletAmount),
          reason: walletReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Adjustment failed", "error");
        return;
      }
      showToast(data.message || "Wallet adjusted", "success");
      setWalletUser(null);
      setWalletAmount("");
      setWalletReason("");
      loadUsers();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          phone: newPhone,
          password: newPassword,
          role: newRole,
          initialBalance: Number(newBalance || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to create user", "error");
        return;
      }
      showToast(data.message || "User created!", "success");
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      setNewPassword("");
      setNewRole("user");
      setNewBalance("0");
      loadUsers();
    } finally {
      setSubmitting(false);
    }
  }

  const parsedAdjAmount = Math.max(0, Number(walletAmount) || 0);
  const previewBalance = walletUser
    ? walletAction === "credit"
      ? walletUser.walletBalance + parsedAdjAmount
      : Math.max(0, walletUser.walletBalance - parsedAdjAmount)
    : 0;

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Users &amp; Wallet Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              View total users, create/edit/delete accounts, inspect orders &amp;
              API keys, and add or deduct wallet funds with audit logs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl gradient-primary px-4 py-2.5 text-xs font-bold text-white"
          >
            <UserPlus className="h-4 w-4" />
            Add New User
          </button>
        </div>

        {/* Summary KPI Strip - 2x2 grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <div className="text-[10px] font-bold text-slate-500">
              Total Registered Users
            </div>
            <div className="mt-1 text-xl font-extrabold text-indigo-700 sm:text-2xl">
              {formatNumber(summary.totalUsers)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <div className="text-[10px] font-bold text-slate-500">
              Active Users
            </div>
            <div className="mt-1 text-xl font-extrabold text-emerald-700 sm:text-2xl">
              {formatNumber(summary.activeUsers)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <div className="text-[10px] font-bold text-slate-500">
              Blocked Users
            </div>
            <div className="mt-1 text-xl font-extrabold text-rose-700 sm:text-2xl">
              {formatNumber(summary.blockedUsers)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <div className="text-[10px] font-bold text-slate-500">
              Total User Wallet Balances
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {formatInr(summary.totalWalletBalance)}
            </div>
          </div>
        </div>

        {/* Search & Status Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:flex-1 sm:min-w-[240px] max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, phone, or referral code..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "blocked", label: "Blocked" },
              { id: "admin", label: "Admins" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                  statusFilter === tab.id
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile single-screen user cards - all fields, no slide */}
        <div className="md:hidden space-y-3">
          {users.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No matching users found.
            </div>
          ) : (
            users.map((u) => (
              <div
                key={u._id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar src={u.avatarUrl} name={u.name} size="sm" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900">
                        {u.name}
                        {u.role === "admin" && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            Admin
                          </span>
                        )}
                        {u.instagramFollowBonusClaimed && (
                          <span className="rounded bg-pink-50 px-1.5 py-0.5 text-[10px] font-bold text-[#9d174d]">
                            IG ₹5
                          </span>
                        )}
                        {u.youtubeSubscribeBonusClaimed && (
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                            YT ₹5
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-slate-500">{u.email}</div>
                      {u.phone && (
                        <div className="font-mono text-[11px] text-slate-500">
                          {u.phone}
                        </div>
                      )}
                    </div>
                  </div>
                  <StatusBadge status={u.isBlocked ? "Blocked" : "Active"} />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Role
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleRole(u)}
                      className={`mt-0.5 rounded-full px-2 py-0.5 font-bold uppercase ${
                        u.role === "admin"
                          ? "bg-indigo-100 text-indigo-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {u.role}
                    </button>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Wallet Balance
                    </div>
                    <div className="mt-0.5 font-extrabold text-slate-900">
                      {formatInr(u.walletBalance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Orders / Spent
                    </div>
                    <div className="mt-0.5 font-bold text-slate-800">
                      {formatNumber(u.orderCount)} · {formatInr(u.totalSpent)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Joined
                    </div>
                    <div className="mt-0.5 text-slate-600">
                      {formatDateTime(u.createdAt)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setWalletUser(u);
                      setWalletAction("credit");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    +/- Balance
                  </button>
                  <button
                    type="button"
                    onClick={() => openInspector(u._id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBlock(u)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                      u.isBlocked
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                    }`}
                  >
                    {u.isBlocked ? (
                      <>
                        <CheckCircle className="h-3.5 w-3.5" />
                        Unblock
                      </>
                    ) : (
                      <>
                        <Ban className="h-3.5 w-3.5" />
                        Block
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteUser(u)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Delete user account"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">User &amp; Phone</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Wallet Balance</th>
                  <th className="px-4 py-3">Orders / Spent</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      No matching users found.
                    </td>
                  </tr>
                )}
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar src={u.avatarUrl} name={u.name} size="sm" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900">
                            {u.name}
                            {u.instagramFollowBonusClaimed && (
                              <span className="rounded bg-pink-50 px-1.5 py-0.5 text-[10px] font-bold text-[#9d174d]">
                                IG ₹5
                              </span>
                            )}
                            {u.youtubeSubscribeBonusClaimed && (
                              <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                YT ₹5
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500">{u.email}</div>
                          {u.phone && (
                            <div className="text-[11px] font-mono text-slate-500">
                              {u.phone}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleRole(u)}
                        className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                          u.role === "admin"
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {u.role}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-slate-900">
                      {formatInr(u.walletBalance)}
                    </td>
                    <td className="px-4 py-3.5">
                      {formatNumber(u.orderCount)} · {formatInr(u.totalSpent)}
                    </td>
                    <td className="px-4 py-3.5">
                      {u.isBlocked ? (
                        <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-bold text-rose-700">
                          Blocked
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                      {formatDateTime(u.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setWalletUser(u);
                            setWalletAction("credit");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-700 hover:bg-indigo-100"
                          title="Add or deduct wallet balance"
                        >
                          <Wallet className="h-3.5 w-3.5" />
                          +/- Balance
                        </button>
                        <button
                          type="button"
                          onClick={() => openInspector(u._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-100"
                          title="Inspect orders, payments & edit user"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBlock(u)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold ${
                            u.isBlocked
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                          }`}
                        >
                          {u.isBlocked ? (
                            <>
                              <CheckCircle className="h-3.5 w-3.5" />
                              Unblock
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5" />
                              Block
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteUser(u)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete user account"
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
          <AdminPagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            label="users"
            onPageChange={setPage}
          />
        </div>

        {/* Manual Wallet Modal */}
        {walletUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
            <form
              onSubmit={handleWalletAdjust}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Add / Remove Wallet Balance
                  </h2>
                  <p className="break-all text-xs text-slate-500">
                    {walletUser.email} · Current:{" "}
                    {formatInr(walletUser.walletBalance)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWalletUser(null)}
                  className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWalletAction("credit")}
                  className={`rounded-xl py-2 text-xs font-bold ${
                    walletAction === "credit"
                      ? "bg-[#15803d] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  + Add Funds
                </button>
                <button
                  type="button"
                  onClick={() => setWalletAction("debit")}
                  className={`rounded-xl py-2 text-xs font-bold ${
                    walletAction === "debit"
                      ? "bg-rose-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  - Deduct Funds
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[50, 100, 500, 1000, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setWalletAmount(String(amt))}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Amount (INR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={walletAmount}
                  onChange={(e) => setWalletAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold"
                />
                {parsedAdjAmount > 0 && (
                  <p className="mt-1 text-[11px] font-semibold text-indigo-700">
                    New Balance After Adjustment: {formatInr(previewBalance)}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Audit Reason (Required)
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={walletReason}
                  onChange={(e) => setWalletReason(e.target.value)}
                  placeholder="Manual UPI settlement / bonus / correction"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl gradient-primary py-3 text-xs font-bold text-white"
              >
                {submitting ? "Processing..." : "Confirm Adjustment"}
              </button>
            </form>
          </div>
        )}

        {/* Create User Modal */}
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
            <form
              onSubmit={handleCreateUser}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  Create New Account
                </h2>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">
                    Phone (Optional)
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold">Role</label>
                  <select
                    value={newRole}
                    onChange={(e) =>
                      setNewRole(e.target.value as "user" | "admin")
                    }
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Password (Min 8)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Initial Balance (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newBalance}
                    onChange={(e) => setNewBalance(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl gradient-primary py-3 text-xs font-bold text-white"
              >
                {submitting ? "Creating..." : "Create User Account"}
              </button>
            </form>
          </div>
        )}

        {/* User Inspector & Editor Modal */}
        {inspectData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 overflow-y-auto">
            <div className="w-full max-w-3xl rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-5 my-2 sm:my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar
                    src={inspectData.user.avatarUrl}
                    name={inspectData.user.name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h2 className="break-all text-base sm:text-lg font-extrabold text-slate-900">
                      {inspectData.user.name} ({inspectData.user.email})
                    </h2>
                    <p className="break-words text-xs text-slate-500">
                      Ref Code: {inspectData.user.referralCode || "—"} · Wallet:{" "}
                      {formatInr(inspectData.wallet.balance)} · Deposited:{" "}
                      {formatInr(inspectData.wallet.totalDeposited)} · Spent:{" "}
                      {formatInr(inspectData.wallet.totalSpent)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectData(null)}
                  className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form
                onSubmit={saveInspectedUser}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase text-slate-700">
                    Profile, Verification &amp; Password Control
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      securityAction(inspectData.user._id, {
                        revokeSessions: true,
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                  >
                    <LogOut className="h-3 w-3" />
                    Force Logout User
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold">Name</label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">Phone</label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="+91..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Reset Password (Optional)
                    </label>
                    <input
                      type="password"
                      minLength={8}
                      value={editNewPassword}
                      onChange={(e) => setEditNewPassword(e.target.value)}
                      placeholder="Leave blank to keep"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-4 text-xs font-bold">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={editEmailVerified}
                        onChange={(e) => setEditEmailVerified(e.target.checked)}
                      />
                      Email Verified
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={editPhoneVerified}
                        onChange={(e) => setEditPhoneVerified(e.target.checked)}
                      />
                      Phone Verified
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={savingUser}
                    className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-4 py-2 text-xs font-bold text-white"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {savingUser ? "Saving..." : "Save User Changes"}
                  </button>
                </div>
              </form>

              {inspectData.apiKeys.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase text-slate-600">
                    Reseller API Keys
                  </h3>
                  {inspectData.apiKeys.map((k) => (
                    <div
                      key={k._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <KeyRound className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        <span className="font-bold">{k.name}</span>
                        <span className="font-mono text-slate-500">
                          ({k.keyPrefix}...)
                        </span>
                        <span className="text-slate-500">
                          · {k.usageCount} calls
                        </span>
                      </div>
                      {k.isActive ? (
                        <button
                          type="button"
                          onClick={() =>
                            securityAction(inspectData.user._id, {
                              revokeApiKeyId: k._id,
                            })
                          }
                          className="shrink-0 rounded-lg bg-rose-50 px-2.5 py-1 font-bold text-rose-700 hover:bg-rose-100"
                        >
                          Revoke Key
                        </button>
                      ) : (
                        <span className="text-slate-400">Revoked</span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="min-w-0 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase text-slate-600">
                    Recent Orders ({inspectData.orders.length})
                  </h3>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {inspectData.orders.length === 0 ? (
                      <p className="text-xs text-slate-400">No orders yet.</p>
                    ) : (
                      inspectData.orders.map((o) => (
                        <div
                          key={o._id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono font-bold text-slate-900">
                                  #{o.orderNumber}
                                </span>
                                <span className="font-bold text-slate-900">
                                  {o.serviceName}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                                {o.platform && (
                                  <span className="rounded bg-white px-1.5 py-0.5 font-bold text-slate-600 ring-1 ring-slate-200">
                                    {o.platform}
                                  </span>
                                )}
                                {o.quantity != null && (
                                  <span>Qty: {o.quantity}</span>
                                )}
                                <span>{formatDateTime(o.createdAt)}</span>
                              </div>
                              {o.link && (
                                <a
                                  href={o.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-1.5 block break-all rounded-lg bg-white px-2 py-1.5 text-[11px] font-medium text-indigo-600 ring-1 ring-indigo-100 hover:bg-indigo-50"
                                >
                                  {o.link}
                                </a>
                              )}
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="font-extrabold text-slate-900">
                                {formatInr(o.totalPrice)}
                              </div>
                              <div className="mt-1">
                                <StatusBadge status={o.status} />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="min-w-0 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase text-slate-600">
                    Recent Wallet Ledger ({inspectData.transactions.length})
                  </h3>
                  <div className="max-h-56 overflow-y-auto space-y-1.5">
                    {inspectData.transactions.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No transactions yet.
                      </p>
                    ) : (
                      inspectData.transactions.map((t) => (
                        <div
                          key={t._id}
                          className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold truncate">
                              {t.description}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {t.transactionId} · {t.type}
                            </div>
                          </div>
                          <div className="shrink-0 text-right ml-2">
                            <div className="font-extrabold">
                              {formatInr(t.amount)}
                            </div>
                            <StatusBadge status={t.status} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
