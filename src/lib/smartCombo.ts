import type { IAdminSetting } from "../models/AdminSetting";
import { Service, type IService } from "../models/Service";
import { decryptSecret } from "./crypto";
import { getInstagramGraphCredentials } from "./instagramFollow";
export {
  calculateSmartComboPricing,
  calculateSmartComboQuantities,
  type SmartComboQuantityResult,
} from "./smartComboMath";

export type SmartComboApiProvider =
  | "auto"
  | "rapidapi_ig_scraper"
  | "apify"
  | "meta_business_discovery"
  | "manual";

export interface ParsedInstagramTarget {
  valid: boolean;
  kind: "profile" | "reel" | "post" | "invalid";
  normalizedUrl: string;
  username: string;
  shortcode: string;
  reason?: string;
}

export interface InstagramMediaSample {
  shortcode: string;
  permalink: string;
  mediaType: "reel" | "video" | "image" | "carousel";
  views: number | null;
  likes: number | null;
  timestamp?: string;
}

export interface InstagramAnalysisResult {
  fetched: boolean;
  requiresManualInput: boolean;
  source:
    | "rapidapi_ig_scraper"
    | "apify"
    | "meta_business_discovery"
    | "manual_fallback";
  parsed: ParsedInstagramTarget;
  username: string;
  followersCount: number | null;
  currentPostViews: number | null;
  currentPostLikes: number | null;
  avgViews: number | null;
  avgLikes: number | null;
  sampleCount: number;
  recentPosts: InstagramMediaSample[];
  suggestedTargetMediaUrl: string;
  statusNote: string;
}

export interface ResolvedSmartComboServices {
  comboService: IService | null;
  viewsService: IService;
  likesService: IService;
}

const RESERVED_IG_PATHS = new Set([
  "explore",
  "accounts",
  "stories",
  "direct",
  "about",
  "legal",
  "privacy",
  "terms",
  "developer",
  "developers",
  "api",
  "static",
  "challenge",
]);

const VALID_HOSTNAME_RE = /^(www\.|m\.)?instagram\.com$/i;
const SAFE_HOSTNAME_RE = /^[a-z0-9.-]+$/i;

/**
 * Parse an Instagram profile URL, Reel/Post URL, or @handle safely.
 */
export function parseInstagramTarget(rawInput: string): ParsedInstagramTarget {
  const cleaned = (rawInput || "").trim();
  if (!cleaned) {
    return {
      valid: false,
      kind: "invalid",
      normalizedUrl: "",
      username: "",
      shortcode: "",
      reason: "Please enter an Instagram Reel, Post, or profile link.",
    };
  }

  // Plain handle (@username or username)
  if (!cleaned.includes("/") && !cleaned.includes("instagram.com")) {
    const handle = cleaned.replace(/^@+/, "").trim();
    if (!/^[A-Za-z0-9._]{1,30}$/.test(handle) || RESERVED_IG_PATHS.has(handle.toLowerCase())) {
      return {
        valid: false,
        kind: "invalid",
        normalizedUrl: "",
        username: "",
        shortcode: "",
        reason: "Enter a valid Instagram URL or @username.",
      };
    }
    return {
      valid: true,
      kind: "profile",
      normalizedUrl: `https://www.instagram.com/${handle}/`,
      username: handle,
      shortcode: "",
    };
  }

  const withScheme = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return {
      valid: false,
      kind: "invalid",
      normalizedUrl: "",
      username: "",
      shortcode: "",
      reason: "Invalid Instagram link format.",
    };
  }

  if (!VALID_HOSTNAME_RE.test(url.hostname)) {
    return {
      valid: false,
      kind: "invalid",
      normalizedUrl: "",
      username: "",
      shortcode: "",
      reason: "Only instagram.com links or usernames are supported.",
    };
  }

  const segments = url.pathname
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0 || RESERVED_IG_PATHS.has(segments[0].toLowerCase())) {
    return {
      valid: false,
      kind: "invalid",
      normalizedUrl: "",
      username: "",
      shortcode: "",
      reason: "Link must point to an Instagram profile, Reel, or Post.",
    };
  }

  // /reel/{code}, /reels/{code}, /p/{code}, /tv/{code}
  const head = segments[0].toLowerCase();
  if ((head === "reel" || head === "reels" || head === "p" || head === "tv") && segments[1]) {
    const shortcode = segments[1].replace(/[^A-Za-z0-9_-]/g, "");
    if (!shortcode) {
      return {
        valid: false,
        kind: "invalid",
        normalizedUrl: "",
        username: "",
        shortcode: "",
        reason: "Missing Instagram Reel or Post shortcode in URL.",
      };
    }
    const isReel = head === "reel" || head === "reels";
    return {
      valid: true,
      kind: isReel ? "reel" : "post",
      normalizedUrl: `https://www.instagram.com/${isReel ? "reel" : "p"}/${shortcode}/`,
      username: "",
      shortcode,
    };
  }

  // /{username}/reel/{code} or /{username}/p/{code}
  if (
    segments.length >= 3 &&
    ["reel", "reels", "p", "tv"].includes(segments[1].toLowerCase())
  ) {
    const username = segments[0].replace(/^@+/, "");
    const isReel = segments[1].toLowerCase().startsWith("reel");
    const shortcode = segments[2].replace(/[^A-Za-z0-9_-]/g, "");
    return {
      valid: Boolean(shortcode),
      kind: shortcode ? (isReel ? "reel" : "post") : "invalid",
      normalizedUrl: shortcode
        ? `https://www.instagram.com/${isReel ? "reel" : "p"}/${shortcode}/`
        : "",
      username,
      shortcode,
      ...(shortcode ? {} : { reason: "Invalid post shortcode in URL." }),
    };
  }

  // /{username}/
  const username = segments[0].replace(/^@+/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(username)) {
    return {
      valid: false,
      kind: "invalid",
      normalizedUrl: "",
      username: "",
      shortcode: "",
      reason: "Invalid Instagram username in URL.",
    };
  }

  return {
    valid: true,
    kind: "profile",
    normalizedUrl: `https://www.instagram.com/${username}/`,
    username,
    shortcode: "",
  };
}

/**
 * Aggregate average views and likes across recent media items.
 */
export function summarizeInstagramMediaStats(samples: InstagramMediaSample[]): {
  avgViews: number | null;
  avgLikes: number | null;
  sampleCount: number;
} {
  const viewValues = samples
    .map((s) => s.views)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0);
  const likeValues = samples
    .map((s) => s.likes)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0);

  const avgViews =
    viewValues.length > 0
      ? Math.round(viewValues.reduce((sum, n) => sum + n, 0) / viewValues.length)
      : null;
  const avgLikes =
    likeValues.length > 0
      ? Math.round(likeValues.reduce((sum, n) => sum + n, 0) / likeValues.length)
      : null;

  return {
    avgViews,
    avgLikes,
    sampleCount: samples.length,
  };
}

/**
 * Decrypt and return configured 3rd-party Instagram Data API credentials.
 */
export function getSmartComboApiCredentials(settings: IAdminSetting): {
  apiProvider: SmartComboApiProvider;
  apiKey: string;
  rapidApiHost: string;
  apifyActorId: string;
} {
  let apiKey = "";
  if (settings.smartComboApiKeyEncrypted) {
    try {
      apiKey = decryptSecret(settings.smartComboApiKeyEncrypted).trim();
    } catch {
      apiKey = "";
    }
  }

  const rawHost = (
    settings.smartComboRapidApiHost || "instagram-scraper-api2.p.rapidapi.com"
  ).trim();
  const rapidApiHost = SAFE_HOSTNAME_RE.test(rawHost)
    ? rawHost
    : "instagram-scraper-api2.p.rapidapi.com";

  const apiProvider = (settings.smartComboApiProvider || "auto") as SmartComboApiProvider;
  if (!apiKey) {
    if (apiProvider === "apify") {
      apiKey = process.env.APIFY_API_TOKEN?.trim() || "";
    } else if (apiProvider === "rapidapi_ig_scraper") {
      apiKey = process.env.RAPIDAPI_INSTAGRAM_KEY?.trim() || "";
    } else {
      apiKey =
        process.env.RAPIDAPI_INSTAGRAM_KEY?.trim() ||
        process.env.APIFY_API_TOKEN?.trim() ||
        "";
    }
  }

  const apifyActorId = (settings.smartComboApifyActorId || "apify~instagram-scraper").trim();
  return { apiProvider, apiKey, rapidApiHost, apifyActorId };
}

/**
 * Resolve underlying active Views and Likes catalog Services from Combo Offer #6290 or overrides.
 */
export async function resolveSmartComboServices(
  settings: IAdminSetting
): Promise<ResolvedSmartComboServices> {
  const sourceServiceId = Number(settings.smartComboSourceServiceId || 6290);
  const comboService = await Service.findOne({ serviceId: sourceServiceId });

  const comboItems = comboService?.comboItems || [];
  const viewsComboItem = comboItems.find((item) =>
    /view/i.test(item.label || "")
  );
  const likesComboItem = comboItems.find((item) =>
    /like/i.test(item.label || "")
  );

  const configuredViewsId = Number(settings.smartComboViewsServiceId || 0);
  const configuredLikesId = Number(settings.smartComboLikesServiceId || 0);

  // Prefer admin-configured multi legs when present (multiple service IDs with
  // clear Views / Likes / Other labels). Falls back to the single
  // smartComboViewsServiceId / smartComboLikesServiceId fields otherwise.
  const legs: Array<{ label: string; serviceId: number; type: string }> =
    Array.isArray(settings.smartComboLegs) ? settings.smartComboLegs : [];
  const viewsLeg = legs.find((l) => String(l.type).toLowerCase() === "views");
  const likesLeg = legs.find((l) => String(l.type).toLowerCase() === "likes");

  const viewsService = await findCatalogLegService({
    preferredServiceId: viewsLeg?.serviceId || configuredViewsId,
    defaultServiceId: 5890,
    comboProviderId: comboService?.providerId,
    comboProviderServiceId: viewsComboItem?.providerServiceId,
    label: "Views",
  });

  const likesService = await findCatalogLegService({
    preferredServiceId: likesLeg?.serviceId || configuredLikesId,
    defaultServiceId: 6095,
    comboProviderId: comboService?.providerId,
    comboProviderServiceId: likesComboItem?.providerServiceId,
    label: "Likes",
  });

  return {
    comboService,
    viewsService,
    likesService,
  };
}

async function findCatalogLegService(params: {
  preferredServiceId: number;
  defaultServiceId: number;
  comboProviderId?: IService["providerId"];
  comboProviderServiceId?: string;
  label: string;
}): Promise<IService> {
  // Use Combo Offer's mapped providerServiceId first when admin keeps the default pairing.
  const useComboMapping =
    (!params.preferredServiceId || params.preferredServiceId === params.defaultServiceId) &&
    params.comboProviderId &&
    params.comboProviderServiceId;

  if (useComboMapping) {
    const mapped = await Service.findOne({
      providerId: params.comboProviderId,
      providerServiceId: params.comboProviderServiceId,
      status: "active",
    });
    if (mapped) return mapped;
  }

  const targetId = params.preferredServiceId || params.defaultServiceId;
  const direct = await Service.findOne({ serviceId: targetId, status: "active" });
  if (direct) return direct;

  if (params.comboProviderId && params.comboProviderServiceId) {
    const fallbackMapped = await Service.findOne({
      providerId: params.comboProviderId,
      providerServiceId: params.comboProviderServiceId,
      status: "active",
    });
    if (fallbackMapped) return fallbackMapped;
  }

  throw new Error(
    `Smart Combo ${params.label} service (#${targetId}) was not found or is not active.`
  );
}

function toFiniteNonNegNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "" || typeof val === "boolean") {
    return null;
  }
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeMediaNode(raw: any): InstagramMediaSample | null {
  if (!raw || typeof raw !== "object") return null;
  const shortcode = String(
    raw.code || raw.shortcode || raw.shortCode || raw.id || ""
  ).trim();
  const rawPermalink = String(raw.permalink || raw.url || "").trim();
  const isVideo =
    Boolean(raw.is_video) ||
    raw.media_type === 2 ||
    /video|reel|clip/i.test(String(raw.media_type || raw.type || raw.product_type || ""));

  const permalink =
    rawPermalink ||
    (shortcode
      ? `https://www.instagram.com/${isVideo ? "reel" : "p"}/${shortcode}/`
      : "");

  const views =
    toFiniteNonNegNumber(raw.play_count) ??
    toFiniteNonNegNumber(raw.video_play_count) ??
    toFiniteNonNegNumber(raw.videoPlayCount) ??
    toFiniteNonNegNumber(raw.video_view_count) ??
    toFiniteNonNegNumber(raw.videoViewCount) ??
    toFiniteNonNegNumber(raw.view_count) ??
    toFiniteNonNegNumber(raw.metrics?.play_count) ??
    toFiniteNonNegNumber(raw.metrics?.view_count) ??
    null;

  const likes =
    toFiniteNonNegNumber(raw.like_count) ??
    toFiniteNonNegNumber(raw.likesCount) ??
    toFiniteNonNegNumber(raw.edge_liked_by?.count) ??
    toFiniteNonNegNumber(raw.edge_media_preview_like?.count) ??
    toFiniteNonNegNumber(raw.metrics?.like_count) ??
    null;

  if (!permalink && views === null && likes === null) return null;

  return {
    shortcode,
    permalink,
    mediaType: isVideo ? "reel" : "image",
    views,
    likes,
    timestamp: raw.taken_at
      ? new Date(Number(raw.taken_at) * 1000).toISOString()
      : raw.timestamp
        ? String(raw.timestamp)
        : undefined,
  };
}

function buildFallbackAnalysis(
  parsed: ParsedInstagramTarget,
  source: InstagramAnalysisResult["source"],
  statusNote: string
): InstagramAnalysisResult {
  return {
    fetched: false,
    requiresManualInput: true,
    source,
    parsed,
    username: parsed.username,
    followersCount: null,
    currentPostViews: null,
    currentPostLikes: null,
    avgViews: null,
    avgLikes: null,
    sampleCount: 0,
    recentPosts: [],
    suggestedTargetMediaUrl:
      parsed.kind === "reel" || parsed.kind === "post" ? parsed.normalizedUrl : "",
    statusNote,
  };
}

async function fetchViaRapidApi(
  parsed: ParsedInstagramTarget,
  apiKey: string,
  host: string
): Promise<InstagramAnalysisResult> {
  const headers = {
    "x-rapidapi-key": apiKey,
    "x-rapidapi-host": host,
    Accept: "application/json",
  };

  let username = parsed.username;
  let currentPostViews: number | null = null;
  let currentPostLikes: number | null = null;
  let followersCount: number | null = null;
  const recentPosts: InstagramMediaSample[] = [];

  if (parsed.kind === "reel" || parsed.kind === "post") {
    const postRes = await fetch(
      `https://${host}/v1/post_info?code_or_id_or_url=${encodeURIComponent(
        parsed.normalizedUrl
      )}`,
      { headers, cache: "no-store", signal: AbortSignal.timeout(10000) }
    );
    if (postRes.ok) {
      const postJson = await postRes.json().catch(() => null);
      const node = postJson?.data || postJson;
      const sample = normalizeMediaNode(node);
      if (sample) {
        currentPostViews = sample.views;
        currentPostLikes = sample.likes;
      }
      const ownerUsername = String(
        node?.user?.username || node?.owner?.username || ""
      ).trim();
      if (ownerUsername) {
        username = ownerUsername;
      }
    }
  }

  if (username) {
    const [infoRes, reelsRes] = await Promise.all([
      fetch(
        `https://${host}/v1/info?username_or_id_or_url=${encodeURIComponent(username)}`,
        { headers, cache: "no-store", signal: AbortSignal.timeout(10000) }
      ).catch(() => null),
      fetch(
        `https://${host}/v1/reels?username_or_id_or_url=${encodeURIComponent(username)}`,
        { headers, cache: "no-store", signal: AbortSignal.timeout(10000) }
      ).catch(() => null),
    ]);

    if (infoRes && infoRes.ok) {
      const infoJson = await infoRes.json().catch(() => null);
      const userObj = infoJson?.data || infoJson;
      followersCount =
        toFiniteNonNegNumber(userObj?.follower_count) ??
        toFiniteNonNegNumber(userObj?.followers_count) ??
        null;
      if (userObj?.username) {
        username = String(userObj.username).trim();
      }
    }

    if (reelsRes && reelsRes.ok) {
      const reelsJson = await reelsRes.json().catch(() => null);
      const items = reelsJson?.data?.items || reelsJson?.items || reelsJson?.data || [];
      if (Array.isArray(items)) {
        for (const item of items.slice(0, 8)) {
          const sample = normalizeMediaNode(item);
          if (sample) recentPosts.push(sample);
        }
      }
    }

    if (recentPosts.length === 0) {
      const postsRes = await fetch(
        `https://${host}/v1/posts?username_or_id_or_url=${encodeURIComponent(username)}`,
        { headers, cache: "no-store", signal: AbortSignal.timeout(10000) }
      ).catch(() => null);
      if (postsRes && postsRes.ok) {
        const postsJson = await postsRes.json().catch(() => null);
        const items = postsJson?.data?.items || postsJson?.items || postsJson?.data || [];
        if (Array.isArray(items)) {
          for (const item of items.slice(0, 8)) {
            const sample = normalizeMediaNode(item);
            if (sample) recentPosts.push(sample);
          }
        }
      }
    }
  }

  const stats = summarizeInstagramMediaStats(recentPosts);
  const hasAnyStats =
    stats.avgViews !== null ||
    stats.avgLikes !== null ||
    currentPostViews !== null ||
    currentPostLikes !== null;

  if (!hasAnyStats) {
    return buildFallbackAnalysis(
      parsed,
      "rapidapi_ig_scraper",
      "Instagram account is private or API returned no public media metrics. Enter average views below to calculate."
    );
  }

  const suggestedTargetMediaUrl =
    parsed.kind === "reel" || parsed.kind === "post"
      ? parsed.normalizedUrl
      : recentPosts.find((p) => p.permalink)?.permalink || "";

  return {
    fetched: true,
    requiresManualInput: false,
    source: "rapidapi_ig_scraper",
    parsed,
    username,
    followersCount,
    currentPostViews,
    currentPostLikes,
    avgViews: stats.avgViews,
    avgLikes: stats.avgLikes,
    sampleCount: stats.sampleCount,
    recentPosts,
    suggestedTargetMediaUrl,
    statusNote: username
      ? `Analyzed @${username} via Instagram Data API (${stats.sampleCount || 1} media checked).`
      : "Analyzed public post/reel metrics via Instagram Data API.",
  };
}

async function fetchViaApify(
  parsed: ParsedInstagramTarget,
  apiKey: string,
  actorId: string
): Promise<InstagramAnalysisResult> {
  const safeActor = encodeURIComponent(actorId || "apify~instagram-scraper");
  const endpoint = `https://api.apify.com/v2/acts/${safeActor}/run-sync-get-dataset-items?token=${encodeURIComponent(
    apiKey
  )}`;

  const payload =
    parsed.kind === "profile"
      ? { directUrls: [parsed.normalizedUrl], resultsType: "posts", resultsLimit: 8 }
      : { directUrls: [parsed.normalizedUrl], resultsType: "details", resultsLimit: 1 };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    return buildFallbackAnalysis(
      parsed,
      "apify",
      `Apify Instagram analyzer returned HTTP ${res.status}. You can enter average views manually below.`
    );
  }

  const items = await res.json().catch(() => null);
  if (!Array.isArray(items) || items.length === 0) {
    return buildFallbackAnalysis(
      parsed,
      "apify",
      "No public media stats found via Apify. Enter average views below."
    );
  }

  const first = items[0] as Record<string, unknown>;
  const username = String(
    first.ownerUsername || first.username || parsed.username || ""
  ).trim();

  const rawMediaList = Array.isArray(first.latestPosts)
    ? first.latestPosts
    : items;
  const recentPosts = rawMediaList
    .slice(0, 8)
    .map((item) => normalizeMediaNode(item))
    .filter((s): s is InstagramMediaSample => Boolean(s));

  if (recentPosts.length === 0 && (first.error || first.errorDescription)) {
    return buildFallbackAnalysis(
      parsed,
      "apify",
      `Apify could not read this link (${String(
        first.errorDescription || first.error
      )}). Enter average views below.`
    );
  }

  const firstSample = recentPosts[0] || null;
  let profileSamples = recentPosts;

  // When analyzing a specific Reel/Post URL, also fetch creator's recent posts so Target uses profile average.
  if (parsed.kind !== "profile" && username) {
    try {
      const profileRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          directUrls: [`https://www.instagram.com/${username}/`],
          resultsType: "posts",
          resultsLimit: 6,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
      if (profileRes.ok) {
        const profileItems = await profileRes.json().catch(() => null);
        if (Array.isArray(profileItems) && profileItems.length > 0) {
          const parsedProfilePosts = profileItems
            .slice(0, 8)
            .map((item) => normalizeMediaNode(item))
            .filter((s): s is InstagramMediaSample => Boolean(s));
          if (parsedProfilePosts.length > 0) {
            profileSamples = parsedProfilePosts;
          }
        }
      }
    } catch {
      // Keep single-post metrics gracefully if profile enrichment times out
    }
  }

  const stats = summarizeInstagramMediaStats(profileSamples);
  if (
    stats.avgViews === null &&
    stats.avgLikes === null &&
    firstSample?.views === null &&
    firstSample?.likes === null
  ) {
    return buildFallbackAnalysis(
      parsed,
      "apify",
      "Apify returned no public view/like metrics for this link. Enter average views below."
    );
  }

  return {
    fetched: true,
    requiresManualInput: false,
    source: "apify",
    parsed,
    username,
    followersCount: toFiniteNonNegNumber(first.followersCount),
    currentPostViews: parsed.kind === "profile" ? null : firstSample?.views ?? null,
    currentPostLikes: parsed.kind === "profile" ? null : firstSample?.likes ?? null,
    avgViews: stats.avgViews,
    avgLikes: stats.avgLikes,
    sampleCount: stats.sampleCount,
    recentPosts: profileSamples,
    suggestedTargetMediaUrl:
      parsed.kind === "reel" || parsed.kind === "post"
        ? parsed.normalizedUrl
        : profileSamples[0]?.permalink || "",
    statusNote: username
      ? `Analyzed @${username} via Apify (${stats.sampleCount} posts checked).`
      : `Analyzed ${stats.sampleCount} media item(s) via Apify.`,
  };
}

async function fetchViaMetaBusinessDiscovery(
  parsed: ParsedInstagramTarget,
  settings: IAdminSetting
): Promise<InstagramAnalysisResult> {
  if (!parsed.username) {
    return buildFallbackAnalysis(
      parsed,
      "meta_business_discovery",
      "Meta Business Discovery requires an @username or profile URL (not only a /reel/ shortcode)."
    );
  }

  const creds = getInstagramGraphCredentials(settings);
  if (!creds.accessToken || !creds.accountId || creds.accessToken.startsWith("IG")) {
    return buildFallbackAnalysis(
      parsed,
      "meta_business_discovery",
      "Meta Business Discovery requires a Facebook-linked IG Business Account ID and token."
    );
  }

  const fields = `business_discovery.username(${parsed.username}){id,username,followers_count,media.limit(8){id,media_type,permalink,like_count,view_count,timestamp}}`;
  const url = `https://graph.facebook.com/v22.0/${encodeURIComponent(
    creds.accountId
  )}?fields=${encodeURIComponent(fields)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${creds.accessToken}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  const payload = await res.json().catch(() => null);
  const bd = payload?.business_discovery;
  if (!res.ok || payload?.error || !bd) {
    const errMsg = payload?.error?.message || `HTTP ${res.status}`;
    return buildFallbackAnalysis(
      parsed,
      "meta_business_discovery",
      `Meta API could not inspect @${parsed.username} (${errMsg}). Enter average views below.`
    );
  }

  const rawList = Array.isArray(bd.media?.data) ? bd.media.data : [];
  const recentPosts = rawList
    .map((m: unknown) => normalizeMediaNode(m))
    .filter((s: InstagramMediaSample | null): s is InstagramMediaSample => Boolean(s));

  const matchingMedia = parsed.shortcode
    ? recentPosts.find((m: InstagramMediaSample) =>
        m.permalink.includes(`/${parsed.shortcode}`)
      )
    : undefined;
  const stats = summarizeInstagramMediaStats(recentPosts);

  return {
    fetched: true,
    requiresManualInput: false,
    source: "meta_business_discovery",
    parsed,
    username: String(bd.username || parsed.username),
    followersCount: toFiniteNonNegNumber(bd.followers_count),
    currentPostViews: matchingMedia?.views ?? null,
    currentPostLikes: matchingMedia?.likes ?? null,
    avgViews: stats.avgViews,
    avgLikes: stats.avgLikes,
    sampleCount: stats.sampleCount,
    recentPosts,
    suggestedTargetMediaUrl:
      parsed.kind === "reel" || parsed.kind === "post"
        ? parsed.normalizedUrl
        : recentPosts[0]?.permalink || "",
    statusNote: `Analyzed @${bd.username || parsed.username} via Meta Business Discovery (${stats.sampleCount} posts).`,
  };
}

/**
 * Analyze an Instagram link or username using configured API with safe manual fallback.
 */
export async function analyzeInstagramTarget(
  settings: IAdminSetting,
  rawUrl: string
): Promise<InstagramAnalysisResult> {
  const parsed = parseInstagramTarget(rawUrl);
  if (!parsed.valid) {
    return buildFallbackAnalysis(
      parsed,
      "manual_fallback",
      parsed.reason || "Enter a valid Instagram link."
    );
  }

  const creds = getSmartComboApiCredentials(settings);
  if (creds.apiProvider === "manual") {
    return buildFallbackAnalysis(
      parsed,
      "manual_fallback",
      "Manual estimation mode active. Enter average/current views below to auto-calculate."
    );
  }

  const isApifyToken =
    creds.apiKey.startsWith("apify_api_") ||
    Boolean(!settings.smartComboApiKeyEncrypted && process.env.APIFY_API_TOKEN && !process.env.RAPIDAPI_INSTAGRAM_KEY);

  const tryRapidApi =
    Boolean(creds.apiKey) &&
    (creds.apiProvider === "rapidapi_ig_scraper" ||
      (creds.apiProvider === "auto" && !isApifyToken));

  if (tryRapidApi) {
    try {
      const rapid = await fetchViaRapidApi(parsed, creds.apiKey, creds.rapidApiHost);
      if (rapid.fetched) return rapid;
      if (creds.apiProvider === "rapidapi_ig_scraper") return rapid;
    } catch {
      if (creds.apiProvider === "rapidapi_ig_scraper") {
        return buildFallbackAnalysis(
          parsed,
          "rapidapi_ig_scraper",
          "Could not reach Instagram Data API right now. Enter average views below."
        );
      }
    }
  }

  const tryApify =
    Boolean(creds.apiKey) &&
    (creds.apiProvider === "apify" ||
      (creds.apiProvider === "auto" && isApifyToken));

  if (tryApify) {
    try {
      const apify = await fetchViaApify(parsed, creds.apiKey, creds.apifyActorId);
      if (apify.fetched) return apify;
      if (creds.apiProvider === "apify") return apify;
    } catch {
      if (creds.apiProvider === "apify") {
        return buildFallbackAnalysis(
          parsed,
          "apify",
          "Apify Instagram request timed out. Enter average views below."
        );
      }
    }
  }

  if (creds.apiProvider === "meta_business_discovery" || creds.apiProvider === "auto") {
    const meta = await fetchViaMetaBusinessDiscovery(parsed, settings);
    if (meta.fetched || creds.apiProvider === "meta_business_discovery") {
      return meta;
    }
  }

  return buildFallbackAnalysis(
    parsed,
    "manual_fallback",
    creds.apiKey
      ? "Could not auto-fetch public metrics for this link. Enter average views below."
      : "No 3rd-party Instagram Data API key configured in Admin Settings yet — enter current/average views below to auto-calculate exact Views, Likes & Price."
  );
}
