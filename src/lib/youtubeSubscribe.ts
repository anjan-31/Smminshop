import { decryptSecret } from "./crypto";
import { withOptionalTransaction } from "./db";
import { getGlobalSettings } from "./settings";
import { formatInr, roundInr } from "./utils";
import { createNotification, creditWalletAtomic } from "./wallet";
import { AdminSetting, User, YoutubeSubscribeClaim } from "@/models";
import type { IAdminSetting } from "../models/AdminSetting";

export const DEFAULT_YOUTUBE_URL = "https://www.youtube.com/@AnjanZV/";
export const DEFAULT_YOUTUBE_CHANNEL_ID = "UCMrEHA84BFtI3l5RRbkCT3g";
export const DEFAULT_YOUTUBE_HANDLE = "AnjanZV";
export const MIN_SUBSCRIBE_WAIT_MS = 4000;
export const ACTIVE_YT_CLAIM_WINDOW_MS = 15 * 60 * 1000;

export function extractYoutubeHandle(url?: string): string {
  const cleaned = (url || DEFAULT_YOUTUBE_URL).trim();
  const handleMatch = cleaned.match(/youtube\.com\/@([A-Za-z0-9._-]+)/i);
  if (handleMatch?.[1]) {
    return handleMatch[1];
  }
  const channelMatch = cleaned.match(/youtube\.com\/channel\/(UC[A-Za-z0-9_-]+)/i);
  if (channelMatch?.[1]) {
    return channelMatch[1];
  }
  const customMatch = cleaned.match(/youtube\.com\/(?:c|user)\/([A-Za-z0-9._-]+)/i);
  if (customMatch?.[1]) {
    return customMatch[1];
  }
  return DEFAULT_YOUTUBE_HANDLE;
}

export function extractYoutubeChannelIdFromUrl(url?: string): string {
  const match = (url || "").match(/youtube\.com\/channel\/(UC[A-Za-z0-9_-]+)/i);
  return match?.[1] || "";
}

export function extractYoutubeChannelIdFromHtml(html: string): string {
  const canonicalMatch = html.match(
    /<link[^>]+rel=["']canonical["'][^>]+href=["']https?:\/\/www\.youtube\.com\/channel\/(UC[A-Za-z0-9_-]+)["']/i
  );
  if (canonicalMatch?.[1]) return canonicalMatch[1];

  const metaMatch = html.match(
    /<meta[^>]+itemprop=["']identifier["'][^>]+content=["'](UC[A-Za-z0-9_-]+)["']/i
  );
  if (metaMatch?.[1]) return metaMatch[1];

  const externalIdMatch = html.match(/"externalId":"(UC[A-Za-z0-9_-]+)"/);
  return externalIdMatch?.[1] || "";
}

export function isEligibleForYoutubePromo(params: { claimed?: boolean }): boolean {
  return !params.claimed;
}

export function evaluateSubscriberIncrease(params: {
  baselineSubscribers: number;
  globalLastVerifiedSubscribers: number | null | undefined;
  currentSubscribers: number;
}): {
  effectiveBaseline: number;
  requiredSubscribers: number;
  increased: boolean;
  nextHighWaterMark: number;
} {
  const base = Math.max(0, Math.floor(params.baselineSubscribers));
  const globalLast =
    typeof params.globalLastVerifiedSubscribers === "number" &&
    Number.isFinite(params.globalLastVerifiedSubscribers)
      ? Math.max(0, Math.floor(params.globalLastVerifiedSubscribers))
      : base;

  const effectiveBaseline = Math.max(base, globalLast);
  const requiredSubscribers = effectiveBaseline + 1;
  const increased = Math.floor(params.currentSubscribers) >= requiredSubscribers;

  return {
    effectiveBaseline,
    requiredSubscribers,
    increased,
    nextHighWaterMark: increased ? requiredSubscribers : effectiveBaseline,
  };
}

export function getYoutubeCredentials(settings: IAdminSetting): {
  apiKey: string;
  channelId: string;
  channelUrl: string;
  handle: string;
  oauthConfigured: boolean;
  verificationMode: "oauth_subscription" | "channel_count";
} {
  let apiKey = "";
  if (settings.youtubeApiKeyEncrypted) {
    try {
      apiKey = decryptSecret(settings.youtubeApiKeyEncrypted).trim();
    } catch {
      apiKey = "";
    }
  }
  if (!apiKey) {
    apiKey =
      process.env.YOUTUBE_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim() ||
      "";
  }

  const channelUrl = settings.youtubeUrl?.trim() || DEFAULT_YOUTUBE_URL;
  const urlChannelId = extractYoutubeChannelIdFromUrl(channelUrl);
  const channelId =
    settings.youtubeChannelId?.trim() ||
    urlChannelId ||
    process.env.YOUTUBE_CHANNEL_ID?.trim() ||
    DEFAULT_YOUTUBE_CHANNEL_ID;

  const oauthConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );

  const verificationMode =
    settings.youtubeVerificationMode === "channel_count"
      ? "channel_count"
      : "oauth_subscription";

  return {
    apiKey,
    channelId,
    channelUrl,
    handle: extractYoutubeHandle(channelUrl),
    oauthConfigured,
    verificationMode,
  };
}

export async function fetchOfficialYoutubeChannelStats(params: {
  apiKey: string;
  channelId?: string;
  handle?: string;
}): Promise<{
  channelId: string;
  title: string;
  subscriberCount: number;
  hiddenSubscriberCount: boolean;
}> {
  const key = params.apiKey.trim();
  if (!key) {
    throw new Error(
      "YouTube Data API key is not configured in Admin Settings or environment variables."
    );
  }

  const query = params.channelId?.trim()
    ? `id=${encodeURIComponent(params.channelId.trim())}`
    : `forHandle=${encodeURIComponent((params.handle || DEFAULT_YOUTUBE_HANDLE).replace(/^@+/, ""))}`;

  const endpoint = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&${query}&key=${encodeURIComponent(key)}`;
  const res = await fetch(endpoint, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  const payload = (await res.json().catch(() => null)) as {
    items?: Array<{
      id?: string;
      snippet?: { title?: string };
      statistics?: {
        subscriberCount?: string;
        hiddenSubscriberCount?: boolean;
      };
    }>;
    error?: { message?: string };
  } | null;

  if (!res.ok || payload?.error) {
    throw new Error(
      payload?.error?.message || `YouTube Data API returned HTTP ${res.status}`
    );
  }

  const channel = payload?.items?.[0];
  if (!channel?.id) {
    throw new Error("YouTube channel could not be found via YouTube Data API v3.");
  }

  const count = Number(channel.statistics?.subscriberCount ?? 0);
  return {
    channelId: channel.id,
    title: channel.snippet?.title || DEFAULT_YOUTUBE_HANDLE,
    subscriberCount: Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0,
    hiddenSubscriberCount: Boolean(channel.statistics?.hiddenSubscriberCount),
  };
}

export async function inspectYoutubeChannelPublic(channelUrl: string): Promise<{
  channelId: string;
  title: string;
  subscriberLabel: string;
}> {
  const res = await fetch(channelUrl || DEFAULT_YOUTUBE_URL, {
    method: "GET",
    headers: { "User-Agent": "Mozilla/5.0", Accept: "text/html" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`YouTube page returned HTTP ${res.status}`);
  }
  const html = await res.text();
  const channelId = extractYoutubeChannelIdFromHtml(html);
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const title = (titleMatch?.[1] || DEFAULT_YOUTUBE_HANDLE)
    .replace(/\s*-\s*YouTube\s*$/i, "")
    .trim();
  const subLabelMatch = html.match(
    /"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]+)"/
  );
  return {
    channelId: channelId || DEFAULT_YOUTUBE_CHANNEL_ID,
    title,
    subscriberLabel: subLabelMatch?.[1] || "",
  };
}

export async function checkUserYoutubeSubscription(params: {
  accessToken: string;
  channelId: string;
}): Promise<{
  subscribed: boolean;
  subscriptionId: string;
}> {
  const endpoint = `https://www.googleapis.com/youtube/v3/subscriptions?part=id,snippet&mine=true&forChannelId=${encodeURIComponent(
    params.channelId
  )}`;

  const res = await fetch(endpoint, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  const payload = (await res.json().catch(() => null)) as {
    items?: Array<{ id?: string }>;
    error?: { message?: string; code?: number };
  } | null;

  if (!res.ok || payload?.error) {
    const msg =
      payload?.error?.message || `YouTube subscription check returned HTTP ${res.status}`;
    throw new Error(msg);
  }

  const first = payload?.items?.[0];
  return {
    subscribed: Boolean(first?.id),
    subscriptionId: first?.id || "",
  };
}

export const YT_ALREADY_CLAIMED_ERR = "YT_ALREADY_CLAIMED";
export const YT_PHONE_DUPLICATE_ERR = "YT_PHONE_DUPLICATE";
export const YT_CONCURRENT_CONSUMED_ERR = "YT_CONCURRENT_CONSUMED";

export async function creditYoutubeSubscribeReward(params: {
  userId: string;
  channelId: string;
  handle: string;
  method: "oauth_subscription" | "channel_count";
  baselineSubscribers?: number;
  verifiedSubscribers?: number;
  ipAddress?: string;
}): Promise<{
  credited: boolean;
  alreadyClaimed?: boolean;
  newBalance?: number;
  rewardInr: number;
}> {
  const settings = await getGlobalSettings();
  const rewardInr = roundInr(
    Math.max(0, Number(settings.youtubeSubscribeRewardInr ?? 5)),
    2
  );
  if (settings.youtubeSubscribeRewardEnabled === false || rewardInr <= 0) {
    throw new Error("YouTube subscribe promotion is currently paused.");
  }

  const user = await User.findById(params.userId);
  if (!user) {
    throw new Error("User account not found.");
  }

  const existingClaim = await YoutubeSubscribeClaim.findOne({ userId: user._id });
  if (user.youtubeSubscribeBonusClaimed || existingClaim?.status === "claimed") {
    return { credited: false, alreadyClaimed: true, rewardInr };
  }

  if (user.phone) {
    const phoneDuplicate = await YoutubeSubscribeClaim.findOne({
      phone: user.phone,
      status: "claimed",
    });
    if (phoneDuplicate) {
      throw new Error(YT_PHONE_DUPLICATE_ERR);
    }
  }

  const txResult = await withOptionalTransaction(async (session) => {
    if (
      params.method === "channel_count" &&
      typeof params.verifiedSubscribers === "number"
    ) {
      const nextCount = params.verifiedSubscribers;
      const evalRes = evaluateSubscriberIncrease({
        baselineSubscribers: params.baselineSubscribers ?? nextCount,
        globalLastVerifiedSubscribers: settings.youtubeLastVerifiedSubscribers,
        currentSubscribers: nextCount,
      });

      const consumed = await AdminSetting.findOneAndUpdate(
        {
          key: "global",
          $or: [
            { youtubeLastVerifiedSubscribers: null },
            { youtubeLastVerifiedSubscribers: { $exists: false } },
            { youtubeLastVerifiedSubscribers: { $lt: nextCount } },
          ],
        },
        {
          $set: {
            youtubeLastVerifiedSubscribers: evalRes.nextHighWaterMark,
            youtubeLastSubscriberSyncAt: new Date(),
          },
        },
        { session: session ?? undefined, returnDocument: "after" }
      );
      if (!consumed) {
        throw new Error(YT_CONCURRENT_CONSUMED_ERR);
      }
    }

    const lockedUser = await User.findOneAndUpdate(
      { _id: user._id, youtubeSubscribeBonusClaimed: { $ne: true } },
      {
        $set: {
          youtubeSubscribeBonusClaimed: true,
          youtubeSubscribePopupDismissed: true,
          youtubeSubscribeClaimedAt: new Date(),
          youtubeSubscribeChannelHandle: params.handle,
        },
      },
      { session: session ?? undefined, returnDocument: "after" }
    );

    if (!lockedUser) {
      throw new Error(YT_ALREADY_CLAIMED_ERR);
    }

    await YoutubeSubscribeClaim.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          email: user.email,
          phone: user.phone || "",
          ipAddress: params.ipAddress || "",
          youtubeChannelId: params.channelId,
          youtubeHandle: params.handle,
          verificationMethod: params.method,
          baselineSubscribers: params.baselineSubscribers ?? 0,
          verifiedSubscribers: params.verifiedSubscribers,
          rewardAmountInr: rewardInr,
          status: "claimed",
          startedAt: existingClaim?.startedAt || new Date(),
          claimedAt: new Date(),
        },
      },
      { upsert: true, session: session ?? undefined, returnDocument: "after" }
    );

    const creditRes = await creditWalletAtomic({
      userId: user._id,
      amount: rewardInr,
      type: "promo_bonus",
      paymentMethod: "youtube_promo",
      description: `YouTube Subscribe Reward (@${params.handle})`,
      metadata: {
        youtubeChannelId: params.channelId,
        youtubeHandle: params.handle,
        verificationMethod: params.method,
        ...(typeof params.verifiedSubscribers === "number"
          ? { verifiedSubscribers: params.verifiedSubscribers }
          : {}),
      },
      session,
    });

    return {
      newBalance: creditRes.wallet.balance,
    };
  });

  await createNotification({
    userId: user._id,
    type: "payment",
    title: `${formatInr(rewardInr)} YouTube Subscribe Bonus Credited!`,
    message: `Thank you for subscribing to @${params.handle} on YouTube! Your subscription has been verified and ${formatInr(rewardInr)} has been added to your wallet.`,
    link: "/dashboard",
    sendEmailToo: true,
  });

  return {
    credited: true,
    newBalance: txResult.newBalance,
    rewardInr,
  };
}
