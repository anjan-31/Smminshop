"use client";

import Image from "next/image";

export function BrandLogo({
  alt = "IND SMM",
  size = "md",
  variant = "light",
  showText = true,
  className = "",
}: {
  alt?: string;
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark-bg";
  showText?: boolean;
  className?: string;
}) {
  const imgSizeClass =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-12 w-12"
      : "h-10 w-10";

  const textSizeClass =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-xl"
      : "text-lg";

  const isDark = variant === "dark-bg";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full ring-2 ${
          isDark
            ? "ring-sky-400/70 shadow-md shadow-sky-500/30"
            : "ring-indigo-600/35 shadow-sm shadow-indigo-500/20"
        }`}
      >
        <Image
          src="/logo.png"
          alt={showText ? "" : alt}
          aria-hidden={showText ? true : undefined}
          width={320}
          height={320}
          sizes="(max-width: 768px) 48px, 48px"
          priority
          className={`${imgSizeClass} object-cover select-none`}
        />
      </span>
      {showText && (
        <span className="flex flex-col leading-none">
          <span
            className={`${textSizeClass} font-black tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}
          >
            IND{" "}
            <span className={isDark ? "text-amber-400" : "text-amber-700"}>
              SMM
            </span>
          </span>
          {size === "lg" && (
            <span
              className={`mt-0.5 text-[10px] font-bold tracking-wide ${
                isDark ? "text-sky-200" : "text-slate-600"
              }`}
            >
              India&apos;s Social Media Growth Partner
            </span>
          )}
        </span>
      )}
    </span>
  );
}
