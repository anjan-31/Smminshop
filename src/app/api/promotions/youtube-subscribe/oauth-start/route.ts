import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { generateRandomToken } from "@/lib/crypto";
import { resolveOAuthOrigin } from "@/lib/googleOAuth";
import { getGlobalSettings } from "@/lib/settings";
import { getYoutubeCredentials } from "@/lib/youtubeSubscribe";
import { Order, YoutubeSubscribeClaim } from "@/models";

export async function GET(req: NextRequest) {
  const origin = resolveOAuthOrigin(req);
  const auth = await requireUser();
  if (!auth.ok) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const { user } = auth.ctx;
  const settings = await getGlobalSettings();
  const creds = getYoutubeCredentials(settings);
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    const dest = new URL("/dashboard", origin);
    dest.searchParams.set("yt_bonus", "error");
    dest.searchParams.set("yt_msg", "Google OAuth credentials are not configured.");
    return NextResponse.redirect(dest);
  }

  if (user.youtubeSubscribeBonusClaimed) {
    const dest = new URL("/dashboard", origin);
    dest.searchParams.set("yt_bonus", "already_claimed");
    return NextResponse.redirect(dest);
  }

  const orderCount = await Order.countDocuments({
    userId: user._id,
    status: { $nin: ["Cancelled", "Refunded"] },
  });
  if (orderCount < 1) {
    const dest = new URL("/dashboard/new-order", origin);
    dest.searchParams.set("yt_bonus", "error");
    dest.searchParams.set(
      "yt_msg",
      "Place at least 1 order first to redeem your YouTube subscribe bonus."
    );
    return NextResponse.redirect(dest);
  }

  if (user.phone) {
    const phoneClaim = await YoutubeSubscribeClaim.findOne({
      phone: user.phone,
      status: "claimed",
    });
    if (phoneClaim) {
      const dest = new URL("/dashboard", origin);
      dest.searchParams.set("yt_bonus", "error");
      dest.searchParams.set(
        "yt_msg",
        "This mobile number has already claimed the YouTube bonus."
      );
      return NextResponse.redirect(dest);
    }
  }

  const redirectUri = `${origin}/api/auth/callback/google`;
  const state = generateRandomToken(24);
  const cookieStore = await cookies();
  cookieStore.set(
    "indsmm_oauth_state",
    JSON.stringify({
      state,
      purpose: "youtube_subscribe",
      userId: user._id.toString(),
      channelId: creds.channelId,
      handle: creds.handle,
      redirectUri,
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: 600,
    }
  );

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set(
    "scope",
    "https://www.googleapis.com/auth/youtube.readonly"
  );
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account consent");

  return NextResponse.redirect(authUrl);
}
