import { decryptSecret } from "./crypto";
import type { IAdminSetting } from "../models/AdminSetting";

export const DEFAULT_INSTAGRAM_URL = "https://www.instagram.com/indsmm.shop/";
export const MIN_FOLLOW_WAIT_MS = 5000;
export const ACTIVE_CLAIM_WINDOW_MS = 15 * 60 * 1000;

export function extractInstagramUsername(url: string): string {
  const cleaned = (url || DEFAULT_INSTAGRAM_URL).trim();
  const match = cleaned.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  if (match?.[1]) {
    return match[1].replace(/\.+$/, "");
  }
  return cleaned.replace(/^@+/, "") || "indsmm.shop";
}

export function normalizeInstagramHandleInput(input?: string): string {
  return (input || "")
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@+/, "")
    .replace(/\/.*$/, "")
    .slice(0, 60);
}

export function isEligibleForInstagramPromo(params: {
  claimed?: boolean;
}): boolean {
  return !params.claimed;
}

export function evaluateFollowerIncrease(params: {
  baselineFollowers: number;
  globalLastVerifiedFollowers: number | null | undefined;
  currentFollowers: number;
}): {
  effectiveBaseline: number;
  requiredFollowers: number;
  increased: boolean;
  nextHighWaterMark: number;
} {
  const base = Math.max(0, Math.floor(params.baselineFollowers));
  const globalLast =
    typeof params.globalLastVerifiedFollowers === "number" &&
    Number.isFinite(params.globalLastVerifiedFollowers)
      ? Math.max(0, Math.floor(params.globalLastVerifiedFollowers))
      : base;

  const effectiveBaseline = Math.max(base, globalLast);
  const requiredFollowers = effectiveBaseline + 1;
  const increased = Math.floor(params.currentFollowers) >= requiredFollowers;

  return {
    effectiveBaseline,
    requiredFollowers,
    increased,
    nextHighWaterMark: increased ? requiredFollowers : effectiveBaseline,
  };
}

export function getInstagramGraphCredentials(settings: IAdminSetting): {
  accessToken: string;
  accountId: string;
} {
  let accessToken = "";
  if (settings.instagramGraphTokenEncrypted) {
    try {
      accessToken = decryptSecret(settings.instagramGraphTokenEncrypted).trim();
    } catch {
      accessToken = "";
    }
  }
  if (!accessToken) {
    accessToken = process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN?.trim() || "";
  }

  const accountId =
    settings.instagramGraphAccountId?.trim() ||
    process.env.INSTAGRAM_GRAPH_ACCOUNT_ID?.trim() ||
    "";

  return { accessToken, accountId };
}

export async function fetchOfficialInstagramFollowerCount(params: {
  accessToken: string;
  accountId?: string;
}): Promise<{
  username: string;
  followersCount: number;
  source: "graph_instagram" | "graph_facebook";
}> {
  const token = params.accessToken.trim();
  const accountId = (params.accountId || "").trim();

  if (!token) {
    throw new Error(
      "Instagram Graph API access token is not configured in Admin Settings or environment variables."
    );
  }

  // Tokens issued via Instagram API with Instagram Login begin with "IG" and query graph.instagram.com/me.
  // Facebook Page-linked IG Business accounts use graph.facebook.com/{ig_business_id}.
  const useFacebookGraph = Boolean(accountId) && !token.startsWith("IG");
  const endpoint = useFacebookGraph
    ? `https://graph.facebook.com/v22.0/${encodeURIComponent(accountId)}?fields=id,username,followers_count`
    : "https://graph.instagram.com/v22.0/me?fields=id,username,followers_count";

  const res = await fetch(endpoint, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  const payload = (await res.json().catch(() => null)) as {
    id?: string;
    username?: string;
    followers_count?: number;
    error?: { message?: string; type?: string; code?: number };
  } | null;

  if (!res.ok || payload?.error) {
    const detail =
      payload?.error?.message || `Meta Graph API returned HTTP ${res.status}`;
    throw new Error(`Instagram verification unavailable: ${detail}`);
  }

  if (
    typeof payload?.followers_count !== "number" ||
    !Number.isFinite(payload.followers_count)
  ) {
    throw new Error(
      "Instagram Graph API response did not include followers_count. Ensure your account is a Business or Creator account with basic/profile read permissions."
    );
  }

  return {
    username: payload.username || "indsmm.shop",
    followersCount: Math.max(0, Math.floor(payload.followers_count)),
    source: useFacebookGraph ? "graph_facebook" : "graph_instagram",
  };
}
