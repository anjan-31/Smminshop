interface SocialEntry {
  key: string;
  label: string;
  url: string;
  svgPath: string;
}

const SOCIAL_SPECS: Array<Omit<SocialEntry, "url"> & { envVal?: string }> = [
  {
    key: "facebook",
    label: "Follow IND SMM on Facebook",
    envVal: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK,
    svgPath:
      "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z",
  },
  {
    key: "instagram",
    label: "Follow @indsmm.shop on Instagram",
    envVal: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM?.trim(),
    svgPath:
      "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm4.5 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm5.5-2.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z",
  },
  {
    key: "youtube",
    label: "Subscribe @AnjanZV on YouTube",
    envVal: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE?.trim(),
    svgPath:
      "M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58zM9.75 15.02V8.98L15.5 12l-5.75 3.02z",
  },
  {
    key: "twitter",
    label: "Follow IND SMM on X (Twitter)",
    envVal: process.env.NEXT_PUBLIC_SOCIAL_TWITTER,
    svgPath:
      "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  },
  {
    key: "linkedin",
    label: "Connect with IND SMM on LinkedIn",
    envVal: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN,
    svgPath:
      "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z",
  },
];

export function getConfiguredSocialProfiles(): SocialEntry[] {
  return SOCIAL_SPECS.map((c) => ({
    key: c.key,
    label: c.label,
    svgPath: c.svgPath,
    url: (c.envVal || "").trim(),
  })).filter((c) => c.url.startsWith("https://") || c.url.startsWith("http://"));
}

export function SocialLinks({
  className = "",
  variant = "light",
}: {
  className?: string;
  variant?: "light" | "dark-bg";
}) {
  const profiles = getConfiguredSocialProfiles();
  if (profiles.length === 0) return null;

  const isDark = variant === "dark-bg";

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {profiles.map((p) => (
        <a
          key={p.key}
          href={p.url}
          target="_blank"
          rel="noopener noreferrer me"
          aria-label={p.label}
          title={p.label}
          className={`inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-xl border transition ${
            isDark
              ? "border-sky-400/30 bg-sky-950/60 text-sky-200 hover:border-amber-300 hover:text-amber-300"
              : "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 fill-current"
          >
            <path d={p.svgPath} />
          </svg>
        </a>
      ))}
    </div>
  );
}
