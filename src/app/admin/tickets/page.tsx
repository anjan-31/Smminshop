"use client";

import { useCallback, useEffect, useState } from "react";
import { Send } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime } from "@/lib/utils";

interface TicketRow {
  _id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  userId?: { name: string; email: string };
  messages: {
    senderRole: "user" | "admin";
    senderName: string;
    message: string;
    createdAt: string;
  }[];
  lastMessageAt: string;
}

export default function AdminTicketsPage() {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadTickets = useCallback(async () => {
    const res = await fetch(
      `/api/admin/tickets?status=${encodeURIComponent(statusFilter)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const list: TicketRow[] = (await res.json()).tickets || [];
      setTickets(list);
      setActiveId((prev) => prev || list[0]?._id || null);
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/tickets?status=${encodeURIComponent(statusFilter)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active || !d) return;
        const list: TicketRow[] = d.tickets || [];
        setTickets(list);
        setActiveId((prev) => prev || list[0]?._id || null);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !reply.trim()) return;
    const res = await fetch(`/api/admin/tickets/${activeId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: reply, status: "answered" }),
    });
    if (res.ok) {
      showToast("Reply sent to customer", "success");
      setReply("");
      loadTickets();
    }
  }

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/admin/tickets/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statusOnly: true, status }),
    });
    loadTickets();
  }

  const active = tickets.find((t) => t._id === activeId) || null;

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Support Tickets Desk
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Respond to user inquiries and manage ticket resolution status.
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="customer_reply">Customer Reply</option>
            <option value="answered">Answered</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-2.5 lg:col-span-5">
            {tickets.map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => setActiveId(t._id)}
                className={`w-full rounded-2xl border p-4 text-left ${
                  activeId === t._id
                    ? "border-indigo-500 bg-indigo-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {t.ticketNumber}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </div>
                <div className="mt-1.5 break-words font-bold text-sm text-slate-900">
                  {t.subject}
                </div>
                <div className="break-all text-xs text-slate-500">
                  {t.userId?.email} · {formatDateTime(t.lastMessageAt)}
                </div>
              </button>
            ))}
          </div>

          <div className="min-w-0 lg:col-span-7">
            {active ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="min-w-0">
                    <h2 className="break-words font-extrabold text-slate-900">
                      {active.subject}
                    </h2>
                    <p className="break-all text-xs text-slate-500">
                      {active.userId?.name} ({active.userId?.email})
                    </p>
                  </div>
                  <select
                    value={active.status}
                    onChange={(e) => updateStatus(active._id, e.target.value)}
                    className="max-w-full min-w-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold"
                  >
                    <option value="open">Open</option>
                    <option value="answered">Answered</option>
                    <option value="customer_reply">Customer Reply</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {active.messages.map((m, i) => (
                    <div
                      key={i}
                      className={`rounded-2xl p-3 text-xs ${
                        m.senderRole === "admin"
                          ? "bg-indigo-50 ml-2 sm:ml-4"
                          : "bg-slate-50 mr-2 sm:mr-4"
                      }`}
                    >
                      <div className="flex flex-wrap justify-between gap-1 font-bold mb-1">
                        <span>
                          {m.senderName} ({m.senderRole})
                        </span>
                        <span className="text-[10px] font-normal text-slate-400">
                          {formatDateTime(m.createdAt)}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-slate-700">
                        {m.message}
                      </p>
                    </div>
                  ))}
                </div>

                <form onSubmit={sendReply} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    required
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Write admin reply..."
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl gradient-primary px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <Send className="h-4 w-4" />
                    Reply
                  </button>
                </form>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                Select a ticket from the list.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
