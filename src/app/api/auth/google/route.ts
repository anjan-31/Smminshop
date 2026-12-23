import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { generateRandomToken } from "@/lib/crypto";
import { resolveOAuthOrigin } from "@/lib/googleOAuth";

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const origin = resolveOAuthOrigin(req);

  if (!clientId || !clientSecret) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set(
      "error",
      "Google authentication is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET."
    );
    return NextResponse.redirect(loginUrl);
  }

  const redirectUri = `${origin}/api/auth/callback/google`;
  const state = generateRandomToken(24);
  const referralCode = req.nextUrl.searchParams.get("ref")?.trim() || "";

  const cookieStore = await cookies();
  cookieStore.set(
    "indsmm_oauth_state",
    JSON.stringify({ state, referralCode, redirectUri }),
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
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(authUrl);
}
