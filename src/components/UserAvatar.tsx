"use client";

import { useState } from "react";
import { getInitials, isValidAvatarUrl } from "@/lib/avatar";

const SIZE_CLASSES = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 sm:h-16 sm:w-16 text-lg",
} as const;

export function UserAvatar({
  src,
  name,
  size = "sm",
  className = "",
}: {
  src?: string | null;
  name?: string | null;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = isValidAvatarUrl(src) ? src!.trim() : "";
  const showImage = Boolean(normalizedSrc) && failedSrc !== normalizedSrc;
  const sizeClass = SIZE_CLASSES[size];

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={normalizedSrc}
        alt={name ? `${name} profile photo` : "User profile photo"}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedSrc(normalizedSrc)}
        className={`${sizeClass} shrink-0 rounded-full object-cover border border-slate-200 bg-slate-100 ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name ? `${name} avatar` : "User avatar"}
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full gradient-primary font-extrabold text-white shadow-xs select-none ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
