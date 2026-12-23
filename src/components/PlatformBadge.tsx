"use client";

import { useId } from "react";

const PLATFORM_STYLES: Record<
  string,
  { bg: string; text: string; border: string }
> = {
  Instagram: {
    bg: "bg-pink-50",
    text: "text-pink-700",
    border: "border-pink-200",
  },
  YouTube: {
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
  },
  Facebook: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  Telegram: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  TikTok: {
    bg: "bg-slate-100",
    text: "text-slate-900",
    border: "border-slate-300",
  },
  "Twitter/X": {
    bg: "bg-zinc-100",
    text: "text-zinc-900",
    border: "border-zinc-300",
  },
  LinkedIn: {
    bg: "bg-sky-50",
    text: "text-sky-800",
    border: "border-sky-200",
  },
  Snapchat: {
    bg: "bg-yellow-50",
    text: "text-amber-900",
    border: "border-amber-200",
  },
  Spotify: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  Pinterest: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
  },
  "Combo Offer": {
    bg: "bg-amber-50",
    text: "text-amber-900",
    border: "border-amber-300",
  },
  "Best Service": {
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-300",
  },
  "Instagram Comment": {
    bg: "bg-fuchsia-50",
    text: "text-fuchsia-800",
    border: "border-fuchsia-200",
  },
  Other: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
  },
};

export function PlatformIcon({
  platform,
  className = "w-4 h-4",
}: {
  platform: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");

  switch (platform) {
    case "Instagram": {
      const gradId = `ig-grad-${uid}`;
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="35%" stopColor="#DD2A7B" />
              <stop offset="70%" stopColor="#8134AF" />
              <stop offset="100%" stopColor="#515BD4" />
            </linearGradient>
          </defs>
          <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill={`url(#${gradId})`} />
          <rect
            x="5.5"
            y="5.5"
            width="13"
            height="13"
            rx="4"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.75"
          />
          <circle
            cx="12"
            cy="12"
            r="3.2"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.75"
          />
          <circle cx="16.1" cy="7.9" r="1" fill="#FFFFFF" />
        </svg>
      );
    }

    case "YouTube":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#FF0000"
            d="M23.1 7.1a2.9 2.9 0 0 0-2.1-2C19.2 4.6 12 4.6 12 4.6s-7.2 0-9 .5a2.9 2.9 0 0 0-2.1 2C.4 8.9.4 12 .4 12s0 3.1.5 4.9a2.9 2.9 0 0 0 2.1 2c1.8.5 9 .5 9 .5s7.2 0 9-.5a2.9 2.9 0 0 0 2.1-2c.5-1.8.5-4.9.5-4.9s0-3.1-.5-4.9Z"
          />
          <path fill="#FFFFFF" d="M9.7 15.3V8.7L15.6 12l-5.9 3.3Z" />
        </svg>
      );

    case "Facebook":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#1877F2" />
          <path
            fill="#FFFFFF"
            d="M15.8 15.2l.5-3.1h-3v-2c0-.9.4-1.7 1.8-1.7h1.4V5.7S15.2 5.5 14 5.5c-2.6 0-4.2 1.5-4.2 4.3v2.3H7v3.1h2.8V23c.7.1 1.4.2 2.2.2.5 0 1-.04 1.4-.1v-7.9h2.4Z"
          />
        </svg>
      );

    case "Telegram": {
      const gradId = `tg-grad-${uid}`;
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#37AEE2" />
              <stop offset="100%" stopColor="#1E96C8" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="11" fill={`url(#${gradId})`} />
          <path
            fill="#FFFFFF"
            d="M17.3 7.3L5.6 11.8c-.8.3-.8.8-.1 1l3 .9 7-4.4c.3-.2.6-.1.4.1l-5.7 5.1-.2 3.1c.3 0 .5-.1.7-.3l1.7-1.6 3.5 2.6c.6.4 1.1.2 1.3-.6l2.3-10.7c.2-.9-.3-1.3-1.2-1Z"
          />
        </svg>
      );
    }

    case "TikTok":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#010101" />
          <path
            fill="#25F4EE"
            d="M16.1 8.4a3.9 3.9 0 0 1-2.4-3.1h-2.1v10a2.1 2.1 0 1 1-1.5-2v-2.2a4.3 4.3 0 1 0 3.7 4.2v-5a6 6 0 0 0 3.5 1.1V9.2a3.9 3.9 0 0 1-1.2-.8Z"
            transform="translate(-0.6,-0.4)"
          />
          <path
            fill="#FE2C55"
            d="M16.1 8.4a3.9 3.9 0 0 1-2.4-3.1h-2.1v10a2.1 2.1 0 1 1-1.5-2v-2.2a4.3 4.3 0 1 0 3.7 4.2v-5a6 6 0 0 0 3.5 1.1V9.2a3.9 3.9 0 0 1-1.2-.8Z"
            transform="translate(0.5,0.4)"
          />
          <path
            fill="#FFFFFF"
            d="M16.1 8.4a3.9 3.9 0 0 1-2.4-3.1h-2.1v10a2.1 2.1 0 1 1-1.5-2v-2.2a4.3 4.3 0 1 0 3.7 4.2v-5a6 6 0 0 0 3.5 1.1V9.2a3.9 3.9 0 0 1-1.2-.8Z"
          />
        </svg>
      );

    case "Twitter/X":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#0F1419" />
          <path
            fill="#FFFFFF"
            d="M15.6 5.8h2.2l-4.8 5.5 5.6 7.4h-4.4l-3.4-4.5-4 4.5H4.6l5.1-5.8-5.4-7.1h4.5l3.1 4.1 3.7-4.1Zm-.8 11.6h1.2L8.4 7.1H7.1l7.7 10.3Z"
          />
        </svg>
      );

    case "LinkedIn":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="#0A66C2" />
          <path
            fill="#FFFFFF"
            d="M7.6 10.1H5.1v8.2h2.5v-8.2ZM6.35 6a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9ZM18.9 13.5c0-2.4-1.3-3.6-3.1-3.6-1.4 0-2.1.8-2.4 1.3v-1.1H11v8.2h2.5v-4.5c0-1.2.2-2.3 1.7-2.3s1.5 1.3 1.5 2.4v4.4H19v-4.8h-.1Z"
          />
        </svg>
      );

    case "Snapchat":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#FFFC00" />
          <path
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="1.25"
            strokeLinejoin="round"
            d="M12 5.4c-2.2 0-3.7 1.5-3.7 3.8 0 .5.1 1.1.2 1.6-.4.2-.8.1-1.1 0-.3-.1-.6.1-.6.4 0 .4.5.7 1.1 1 .2.1.4.3.2.7-.5 1.1-1.6 1.8-2.8 2.1-.3.1-.4.3-.3.6.2.4.9.7 1.9.9.2.1.3.3.4.6.1.3.3.4.7.3.5-.1 1-.2 1.7.1.7.3 1.4.8 2.3.8s1.6-.5 2.3-.8c.7-.3 1.2-.2 1.7-.1.4.1.6 0 .7-.3.1-.3.2-.5.4-.6 1-.2 1.7-.5 1.9-.9.1-.3 0-.5-.3-.6-1.2-.3-2.3-1-2.8-2.1-.2-.4 0-.6.2-.7.6-.3 1.1-.6 1.1-1 0-.3-.3-.5-.6-.4-.3.1-.7.2-1.1 0 .1-.5.2-1.1.2-1.6 0-2.3-1.5-3.8-3.7-3.8Z"
          />
        </svg>
      );

    case "Spotify":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#1DB954" />
          <path
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            d="M6.8 9.6c3.6-1 7.6-.8 10.9.9M7.6 12.8c2.9-.8 6.2-.6 8.9.7M8.5 15.8c2.2-.5 4.7-.4 6.8.6"
          />
        </svg>
      );

    case "Pinterest":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#E60023" />
          <path
            fill="#FFFFFF"
            d="M12.2 5.7c-3.8 0-6 2.5-6 5.2 0 1.3.7 2.8 1.9 3.3.2.1.3 0 .4-.2l.3-1c0-.1 0-.2-.1-.3-.4-.5-.7-1.2-.7-1.9 0-1.9 1.4-3.6 3.9-3.6 2.1 0 3.5 1.4 3.5 3.4 0 2.3-1.2 4-2.7 4-.9 0-1.5-.7-1.3-1.6.2-1 .7-2.1.7-2.8 0-.6-.3-1.2-1.1-1.2-.9 0-1.6.9-1.6 2.1 0 .8.3 1.3.3 1.3l-1 4.4c-.3 1.3 0 2.9 0 3 .1.1.2.1.2 0 .1-.2 1.2-1.5 1.5-2.8l.5-2c.4.7 1.3 1.2 2.3 1.2 3 0 5.1-2.7 5.1-6.1 0-3-2.6-5.2-6.1-5.2Z"
          />
        </svg>
      );

    case "Instagram Comment": {
      const gradId = `igc-grad-${uid}`;
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="45%" stopColor="#DD2A7B" />
              <stop offset="100%" stopColor="#8134AF" />
            </linearGradient>
          </defs>
          <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill={`url(#${gradId})`} />
          <path
            d="M7.5 8.5h9a1.5 1.5 0 0 1 1.5 1.5v4.5a1.5 1.5 0 0 1-1.5 1.5H11l-3 2.5V16H7.5A1.5 1.5 0 0 1 6 14.5V10a1.5 1.5 0 0 1 1.5-1.5Z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M9 11.4h6M9 13.7h4"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    default: {
      const gradId = `other-grad-${uid}`;
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="10.5" fill={`url(#${gradId})`} />
          <ellipse
            cx="12"
            cy="12"
            rx="4.6"
            ry="10"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.4"
          />
          <path
            d="M2.4 12h19.2M3.8 8h16.4M3.8 16h16.4"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.4"
          />
        </svg>
      );
    }
  }
}

const PLATFORM_DARK_STYLES: Record<
  string,
  { bg: string; text: string; border: string }
> = {
  Instagram: { bg: "bg-pink-500/12", text: "text-pink-300", border: "border-pink-400/25" },
  YouTube: { bg: "bg-red-500/12", text: "text-red-300", border: "border-red-400/25" },
  Facebook: { bg: "bg-blue-500/12", text: "text-blue-300", border: "border-blue-400/25" },
  Telegram: { bg: "bg-sky-500/12", text: "text-sky-300", border: "border-sky-400/25" },
  TikTok: { bg: "bg-white/10", text: "text-slate-100", border: "border-white/20" },
  "Twitter/X": { bg: "bg-zinc-500/15", text: "text-zinc-200", border: "border-zinc-400/25" },
  LinkedIn: { bg: "bg-sky-500/12", text: "text-sky-200", border: "border-sky-400/25" },
  Snapchat: { bg: "bg-yellow-500/12", text: "text-yellow-200", border: "border-yellow-400/25" },
  Spotify: { bg: "bg-emerald-500/12", text: "text-emerald-300", border: "border-emerald-400/25" },
  Pinterest: { bg: "bg-rose-500/12", text: "text-rose-300", border: "border-rose-400/25" },
  "Combo Offer": { bg: "bg-amber-500/12", text: "text-amber-300", border: "border-amber-400/25" },
  "Best Service": { bg: "bg-emerald-500/12", text: "text-emerald-300", border: "border-emerald-400/25" },
  "Instagram Comment": { bg: "bg-fuchsia-500/12", text: "text-fuchsia-300", border: "border-fuchsia-400/25" },
  Other: { bg: "bg-[#8B5CF6]/15", text: "text-[#A78BFA]", border: "border-[#A78BFA]/25" },
};

export function PlatformBadge({
  platform,
  variant = "light",
}: {
  platform: string;
  variant?: "light" | "dark";
}) {
  const palette = variant === "dark" ? PLATFORM_DARK_STYLES : PLATFORM_STYLES;
  const style = palette[platform] || palette.Other;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.bg} ${style.text} ${style.border}`}
    >
      <PlatformIcon platform={platform} className="w-3.5 h-3.5 shrink-0" />
      {platform}
    </span>
  );
}
