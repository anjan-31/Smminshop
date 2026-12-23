"use client";

import { useState } from "react";
import { Mail, MessageSquare, Send, MapPin } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export function ContactClient() {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to send message", "error");
        return;
      }
      showToast(data.message || "Message received!", "success");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      showToast("Network error while sending message", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5 min-w-0">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className="h-6 w-6 text-[#15803d]"
          >
            <path d="M12.04 2C6.51 2 2 6.48 2 12c0 1.98.58 3.91 1.67 5.56L2.02 22l4.59-1.51A9.98 9.98 0 0 0 12.04 22c5.52 0 10-4.48 10-10S17.56 2 12.04 2Zm5.82 14.13c-.24.68-1.42 1.3-1.97 1.38-.51.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.3-5.07-4.5-.15-.2-1.21-1.6-1.21-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.15.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.08.13.08.73-.17 1.41Z" />
          </svg>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            WhatsApp Support
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Instant WhatsApp chat for order tracking, wallet add-funds help, and reseller inquiries.
          </p>
          <a
            href="https://wa.me/919404674152?text=Hello%20IND%20SMM%20Support%2C%20I%20need%20assistance."
rel="noopener noreferrer nofollow"
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#15803d] underline-offset-2 hover:underline"
          >
            +91 94046 74152 (Chat on WhatsApp)
          </a>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <Mail className="h-6 w-6 text-indigo-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Email Support
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            24/7 ticket &amp; email support for order and billing queries.
          </p>
          <a
            href="mailto:indsmmshop@gmail.com"
            className="mt-2 inline-block break-all text-sm font-bold text-indigo-700 underline-offset-2 hover:underline"
          >
            indsmmshop@gmail.com
          </a>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className="h-6 w-6 text-[#9d174d]"
          >
            <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm4.5 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm5.5-2.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
          </svg>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Official Instagram (@indsmm.shop)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Follow our official Instagram page for updates and claim a one-time
            ₹5 wallet bonus on login after verified follow!
          </p>
          <a
            href="https://www.instagram.com/indsmm.shop/"
rel="noopener noreferrer nofollow"
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#9d174d] underline-offset-2 hover:underline"
          >
            @indsmm.shop (Follow on Instagram)
          </a>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className="h-6 w-6 text-red-600"
          >
            <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58zM9.75 15.02V8.98L15.5 12l-5.75 3.02z" />
          </svg>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Official YouTube (@AnjanZV)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Subscribe to our official YouTube channel and claim a one-time ₹5
            wallet bonus in your dashboard after verified subscription!
          </p>
          <a
            href="https://www.youtube.com/@AnjanZV/"
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-red-700 underline-offset-2 hover:underline"
          >
            @AnjanZV (Subscribe on YouTube)
          </a>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <MessageSquare className="h-6 w-6 text-indigo-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Dashboard Support Tickets
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Already registered? Open a prioritized ticket inside your dashboard
            for fastest order-linked assistance.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <MapPin className="h-6 w-6 text-indigo-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            India Operations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Serving creators, agencies, and child panels across India in INR
            (IST Business Desk).
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 lg:col-span-7 min-w-0 space-y-4"
      >
        <h2 className="text-xl font-extrabold text-slate-900">
          Send a Message
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Your Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Subject
          </label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Reseller API pricing inquiry"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Message
          </label>
          <textarea
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="How can our team assist you?"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl gradient-primary px-6 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Sending..." : "Send Message"}
        </button>
      </form>
    </div>
  );
}
