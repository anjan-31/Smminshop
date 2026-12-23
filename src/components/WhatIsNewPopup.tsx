"use client";

import { useCallback, useState } from "react";
import { Bell, X, Sparkles, ArrowRight } from "lucide-react";

interface Announcement {
  _id: string;
  title: string;
  message: string;
  link: string;
  isActive: boolean;
  showFrom: string;
  showUntil: string | null;
  createdAt: string;
}

interface WhatIsNewPopupProps {
  announcements: Announcement[];
  onDismiss?: () => void;
}

export function WhatIsNewPopup({
  announcements,
  onDismiss,
}: WhatIsNewPopupProps) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem("indsmm:dismissed_announcements");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return new Set(parsed);
        }
      }
    } catch {
      // ignore
    }
    return new Set();
  });

  const activeAnnouncements = announcements.filter(
    (a) => a.isActive && !dismissedIds.has(a._id)
  );

  const current = activeAnnouncements[0];

  const dismiss = useCallback(() => {
    if (!current) return;
    const next = new Set(dismissedIds);
    next.add(current._id);
    setDismissedIds(next);
    try {
      localStorage.setItem(
        "indsmm:dismissed_announcements",
        JSON.stringify(Array.from(next))
      );
    } catch {
      // ignore
    }
    onDismiss?.();
  }, [current, dismissedIds, onDismiss]);

  const showNext = useCallback(() => {
    if (!current) return;
    const next = new Set(dismissedIds);
    next.add(current._id);
    setDismissedIds(next);
    try {
      localStorage.setItem(
        "indsmm:dismissed_announcements",
        JSON.stringify(Array.from(next))
      );
    } catch {
      // ignore
    }
  }, [current, dismissedIds]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="What's New"
    >
      <div
        className="max-w-md w-full rounded-2xl border border-indigo-200 bg-white p-6 shadow-2xl text-slate-900"
      >
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600 shrink-0">
            <Bell className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-4 w-4 text-indigo-500 shrink-0" />
              <h3 className="text-sm font-extrabold text-slate-900">
                What&apos;s New
              </h3>
            </div>
            <div className="text-sm text-slate-700 leading-relaxed mb-3">
              {current.title}
            </div>
            <div className="text-xs text-slate-500 mb-4">
              {current.message}
            </div>
            {current.link ? (
              <a
                href={current.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition"
              >
                View Details <ArrowRight className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <X className="h-3.5 w-3.5" /> Close
          </button>
          {announcements.filter(
            (a) => a.isActive && !dismissedIds.has(a._id) && a._id !== current._id
          ).length > 0 ? (
            <button
              type="button"
              onClick={showNext}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
            >
              Next <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Close on backdrop click */}
      <button
        type="button"
        onClick={dismiss}
        className="absolute inset-0"
        aria-hidden="true"
      />
    </div>
  );
}
