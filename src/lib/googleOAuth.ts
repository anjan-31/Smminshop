import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { ensureWalletForUser, requireUser, setSessionCookie } from "./auth";
import { generateReferralCode } from "./crypto";
import { connectDB } from "./db";
import { createAuditLog, getGlobalSettings } from "./settings";
import { getClientIp } from "./utils";
import {
  checkUserYoutubeSubscription,
  creditYoutubeSubscribeReward,
  DEFAULT_YOUTUBE_CHANNEL_ID,
  DEFAULT_YOUTUBE_HANDLE,
  YT_ALREADY_CLAIMED_ERR,
  YT_PHONE_DUPLICATE_ERR,
} from "./youtubeSubscribe";
import { Referral, User } from "@/models";

export function resolveOAuthOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto =
    req.headers.get("x-forwarded-proto")?.split(",")[0].trim() ||
    req.nextUrl.protocol.replace(":", "") ||
    "http";

  if (host) {
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || req.nextUrl.origin;
}

export async function handleGoogleOAuthCallback(req: NextRequest) {
  const origin = resolveOAuthOrigin(req);
  const loginFail = (msg: string) => {
    const url = new URL("/login", origin);
    url.searchParams.set("error", msg);
    return NextResponse.redirect(url);
  };
  const ytRedirect = (status: string, msg?: string) => {
    const url = new URL("/dashboard", origin);
    url.searchParams.set("yt_bonus", status);
    if (msg) url.searchParams.set("yt_msg", msg);
    return NextResponse.redirect(url);
  };

  try {
    const oauthErr = req.nextUrl.searchParams.get("error");
    const code = req.nextUrl.searchParams.get("code");
    const state = req.nextUrl.searchParams.get("state");

    const cookieStore = await cookies();
    const rawCookie = cookieStore.get("indsmm_oauth_state")?.value;
    cookieStore.delete("indsmm_oauth_state");

    if (!rawCookie) {
      return loginFail("Google authentication session expired or cancelled.");
    }

    let expectedState = "";
    let referralCode = "";
    let savedRedirectUri = "";
    let purpose = "login";
    let ytUserId = "";
    let ytChannelId = DEFAULT_YOUTUBE_CHANNEL_ID;
    let ytHandle = DEFAULT_YOUTUBE_HANDLE;
    try {
      const parsed = JSON.parse(rawCookie);
      expectedState = parsed.state || "";
      referralCode = parsed.referralCode || "";
      savedRedirectUri = parsed.redirectUri || "";
      purpose = parsed.purpose || "login";
      ytUserId = parsed.userId || "";
      ytChannelId = parsed.channelId || DEFAULT_YOUTUBE_CHANNEL_ID;
      ytHandle = parsed.handle || DEFAULT_YOUTUBE_HANDLE;
    } catch {
      return loginFail("Invalid OAuth state.");
    }

    const isYoutubeVerify = purpose === "youtube_subscribe";

    if (oauthErr) {
      return isYoutubeVerify
        ? ytRedirect("cancelled", "YouTube verification permission was cancelled — ₹0 credited.")
        : loginFail("Google sign-in was cancelled.");
    }

    if (!code || !state || state !== expectedState) {
      return isYoutubeVerify
        ? ytRedirect("error", "Verification session expired or state mismatched. Please try again.")
        : loginFail("Invalid OAuth security state.");
    }

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      return isYoutubeVerify
        ? ytRedirect("error", "Google OAuth credentials missing on server.")
        : loginFail("Google OAuth credentials missing on server.");
    }

    const redirectUri =
      savedRedirectUri || `${origin}/api/auth/callback/google`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return isYoutubeVerify
        ? ytRedirect("error", "Could not verify Google token for YouTube.")
        : loginFail("Could not exchange Google authorization code.");
    }

    if (isYoutubeVerify) {
      const sessionAuth = await requireUser();
      if (!sessionAuth.ok || sessionAuth.ctx.user._id.toString() !== ytUserId) {
        return ytRedirect("error", "Please keep the same account logged in while verifying YouTube.");
      }

      try {
        await connectDB();
        const subCheck = await checkUserYoutubeSubscription({
          accessToken: String(tokenData.access_token),
          channelId: ytChannelId,
        });
        if (!subCheck.subscribed) {
          return ytRedirect(
            "not_subscribed",
            `Subscription to @${ytHandle} was not detected on the selected Google/YouTube account — ₹0 credited. Please subscribe first and retry.`
          );
        }

        const rewardRes = await creditYoutubeSubscribeReward({
          userId: ytUserId,
          channelId: ytChannelId,
          handle: ytHandle,
          method: "oauth_subscription",
          ipAddress: getClientIp(req.headers),
        });

        if (rewardRes.alreadyClaimed) {
          return ytRedirect(
            "already_claimed",
            "Your YouTube subscribe bonus has already been credited."
          );
        }
        return ytRedirect(
          "credited",
          `Verified subscription to @${ytHandle}! ₹${rewardRes.rewardInr} added to your wallet.`
        );
      } catch (ytErr) {
        const msg = ytErr instanceof Error ? ytErr.message : "YouTube verification error";
        if (msg === YT_PHONE_DUPLICATE_ERR) {
          return ytRedirect("error", "This mobile number has already claimed the YouTube bonus.");
        }
        if (msg === YT_ALREADY_CLAIMED_ERR) {
          return ytRedirect("already_claimed", "YouTube subscribe bonus already claimed.");
        }
        return ytRedirect("api_error", msg);
      }
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    const profile = await profileRes.json();

    if (!profileRes.ok || !profile.email || !profile.email_verified) {
      return loginFail("Google account email is missing or unverified.");
    }

    await connectDB();
    const email = String(profile.email).toLowerCase();
    let user = await User.findOne({ email });

    if (user) {
      if (user.isBlocked) {
        return loginFail(
          user.blockReason
            ? `Account suspended: ${user.blockReason}`
            : "Your account has been suspended."
        );
      }
      if (!user.googleId) {
        user.googleId = String(profile.sub);
      }
      if (!user.isVerified) {
        user.isVerified = true;
      }
      if (profile.picture) {
        user.avatarUrl = String(profile.picture);
      }
      user.lastLoginAt = new Date();
      if (!user.instagramFollowBonusClaimed) {
        user.instagramFollowPopupDismissed = false;
      }
      if (!user.youtubeSubscribeBonusClaimed) {
        user.youtubeSubscribePopupDismissed = false;
      }
      await user.save();
    } else {
      const settings = await getGlobalSettings();
      let referrer = null;
      if (referralCode) {
        referrer = await User.findOne({
          referralCode: referralCode.trim().toUpperCase(),
          isBlocked: false,
        });
      }

      const displayName = String(profile.name || email.split("@")[0]).slice(
        0,
        80
      );

      user = await User.create({
        name: displayName,
        email,
        googleId: String(profile.sub),
        avatarUrl: profile.picture ? String(profile.picture) : undefined,
        role: "user",
        isVerified: true,
        phoneVerified: false,
        isBlocked: false,
        referralCode: generateReferralCode(displayName),
        referredBy: referrer ? referrer._id : undefined,
        lastLoginAt: new Date(),
      });

      if (referrer) {
        await Referral.create({
          referrerId: referrer._id,
          referredUserId: user._id,
          referralCode: referrer.referralCode,
          commissionPercent: settings.referralCommissionPercent,
          status: "pending",
        });
      }
    }

    await ensureWalletForUser(user._id);
    await setSessionCookie(user);

    await createAuditLog({
      actorId: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "USER_GOOGLE_LOGIN",
      targetType: "User",
      targetId: user._id.toString(),
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.redirect(
      new URL(user.role === "admin" ? "/admin" : "/dashboard", origin)
    );
  } catch (err) {
    console.error("[Auth:GoogleCallback]", err);
    const msg = err instanceof Error ? err.message : "";
    if (
      msg.includes("bad auth") ||
      msg.includes("MONGODB_URI") ||
      msg.includes("Server selection timed out")
    ) {
      return loginFail(
        "Database authentication failed. Check MONGODB_URI password & Atlas Network Access."
      );
    }
    return loginFail("Google sign-in failed. Please try again.");
  }
}
