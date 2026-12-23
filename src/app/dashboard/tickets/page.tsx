"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Send, MessageSquare } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateTime } from "@/lib/utils";

interface TicketMessage {
  senderRole: "user" | "admin";
  senderName: string;
  message: string;
  createdAt: string;
}

interface TicketItem {
  _id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  relatedOrderId?: string;
  messages: TicketMessage[];
  lastMessageAt: string;
}

export default function TicketsPage() {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("order");
  const [priority, setPriority] = useState("medium");
  const [relatedOrderId, setRelatedOrderId] = useState("");
  const [message, setMessage] = useState("");
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = useCallback(async () => {
    const res = await fetch("/api/tickets", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      const list: TicketItem[] = data.tickets || [];
      setTickets(list);
      setActiveId((prev) => prev || list[0]?._id || null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/tickets", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const list: TicketItem[] = data.tickets || [];
        setTickets(list);
        setActiveId((prev) => prev || list[0]?._id || null);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          category,
          priority,
          relatedOrderId,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to open ticket", "error");
        return;
      }
      showToast(data.message || "Ticket created!", "success");
      setSubject("");
      setRelatedOrderId("");
      setMessage("");
      setShowNew(false);
      await loadTickets();
      setActiveId(data.ticket?._id || null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !replyText.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/tickets/${activeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyText }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to send reply", "error");
        return;
      }
      setReplyText("");
      await loadTickets();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCloseTicket(id: string) {
    const res = await fetch(`/api/tickets/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "close" }),
    });
    if (res.ok) {
      showToast("Ticket closed", "info");
      loadTickets();
    }
  }

  const activeTicket = tickets.find((t) => t._id === activeId) || null;

  return (
    <DashboardShell>
      {() => (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Support Tickets
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Communicate directly with our support team on orders, payments, or
                API setup.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl gradient-primary px-4 py-2.5 text-xs font-bold text-white shadow-sm"
            >
              <Plus className="h-4 w-4" />
              {showNew ? "Close Form" : "New Ticket"}
            </button>
          </div>

          {showNew && (
            <form
              onSubmit={handleCreate}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
            >
              <h2 className="text-base font-extrabold text-slate-900">
                Create Support Ticket
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Order speed / Refill inquiry"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Related Order ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={relatedOrderId}
                    onChange={(e) => setRelatedOrderId(e.target.value)}
                    placeholder="#100042"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none"
                  >
                    <option value="order">Order Issue</option>
                    <option value="payment">Payment / UPI Deposit</option>
                    <option value="api">Reseller API</option>
                    <option value="service">Service Inquiry</option>
                    <option value="account">Account</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full max-w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your request clearly..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl gradient-primary px-5 py-2.5 text-xs font-bold text-white"
              >
                {submitting ? "Submitting..." : "Submit Ticket"}
              </button>
            </form>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Ticket List */}
            <div className="min-w-0 space-y-2.5 lg:col-span-5">
              {tickets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  No support tickets yet.
                </div>
              ) : (
                tickets.map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => setActiveId(t._id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      activeId === t._id
                        ? "border-indigo-500 bg-indigo-50/40 shadow-xs"
                        : "border-slate-200 bg-white hover:border-indigo-200"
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
                    <div className="mt-2 break-words font-bold text-sm text-slate-900">
                      {t.subject}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      Updated {formatDateTime(t.lastMessageAt)}
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Thread */}
            <div className="min-w-0 lg:col-span-7">
              {activeTicket ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col h-full">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="min-w-0">
                      <h2 className="break-words text-base font-extrabold text-slate-900">
                        {activeTicket.subject}
                      </h2>
                      <p className="break-words text-xs text-slate-500">
                        {activeTicket.ticketNumber} · {activeTicket.category}
                        {activeTicket.relatedOrderId
                          ? ` · Order ${activeTicket.relatedOrderId}`
                          : ""}
                      </p>
                    </div>
                    {activeTicket.status !== "closed" && (
                      <button
                        type="button"
                        onClick={() => handleCloseTicket(activeTicket._id)}
                        className="shrink-0 rounded-lg border border-slate-200 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
                      >
                        Close Ticket
                      </button>
                    )}
                  </div>

                  <div className="my-4 space-y-3 max-h-96 overflow-y-auto pr-1">
                    {activeTicket.messages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`rounded-2xl p-3.5 text-xs ${
                          m.senderRole === "admin"
                            ? "bg-indigo-50 border border-indigo-100 ml-2 sm:ml-4"
                            : "bg-slate-50 border border-slate-200 mr-2 sm:mr-4"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-slate-900">
                            {m.senderName}{" "}
                            {m.senderRole === "admin" ? "(Support Team)" : "(You)"}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatDateTime(m.createdAt)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap break-words text-slate-700 leading-relaxed">
                          {m.message}
                        </p>
                      </div>
                    ))}
                  </div>

                  {activeTicket.status !== "closed" && (
                    <form onSubmit={handleReply} className="mt-auto flex gap-2 pt-3 border-t border-slate-100">
                      <input
                        type="text"
                        required
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl gradient-primary px-4 py-2.5 text-xs font-bold text-white"
                      >
                        <Send className="h-4 w-4" />
                        Send
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-sm text-slate-500">
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Select a ticket to view conversation
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
