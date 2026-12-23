"use client";

import Image from "next/image";

export function BrandLogo({
  alt = "SMMin",
  size = "md",
  variant = "light",
  showText = true,
  showTagline,
  className = "",
}: {
  alt?: string;
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark-bg";
  showText?: boolean;
  showTagline?: boolean;
  className?: string;
}) {
  const imgSizeClass =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-11 w-11"
      : "h-9 w-9";

  const textSizeClass =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-xl"
      : "text-lg";

  const isLight = variant === "light";
  const shouldShowTagline = showTagline ?? size === "lg";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className={`relative inline-flex shrink-0 overflow-hidden ${
          size === "sm" ? "rounded-lg" : "rounded-xl"
        } ring-1 ${
          isLight
            ? "ring-[#8B5CF6]/40 shadow-sm shadow-[#8B5CF6]/20"
            : "ring-[#A78BFA]/45 shadow-[0_0_20px_-4px_rgba(139,92,246,0.55)]"
        }`}
      >
        <Image
          src="/logo.png"
          alt={showText ? "" : alt}
          aria-hidden={showText ? true : undefined}
          width={320}
          height={320}
          sizes="48px"
          priority
          className={`${imgSizeClass} object-cover select-none`}
        />
      </span>
      {showText && (
        <span className="flex flex-col leading-none">
          <span
            className={`${textSizeClass} font-extrabold tracking-tight ${
              isLight ? "text-slate-900" : "text-[#F8FAFC]"
            }`}
          >
            SMM
            <span className={isLight ? "text-[#7C3AED]" : "text-[#A78BFA]"}>
              in
            </span>
          </span>
          {shouldShowTagline && (
            <span
              className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                isLight ? "text-slate-500" : "text-[#A78BFA]/80"
              }`}
            >
              India&apos;s Growth Partner
            </span>
          )}
        </span>
      )}
    </span>
  );
}
