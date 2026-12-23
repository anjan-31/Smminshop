import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/jwt";
import { getSlugForPlatform } from "@/lib/platformsSeo";

const NOINDEX_PREFIXES = [
  "/dashboard",
  "/admin",
  "/api",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

function addSecurityHeaders(res: NextResponse, noIndex = false): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (noIndex) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return res;
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const shouldNoIndex = NOINDEX_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  // Clean 301 redirect for legacy ?platform=X URLs (when no search query q is attached)
  if (
    pathname === "/services" &&
    searchParams.has("platform") &&
    !searchParams.has("q")
  ) {
    const plat = searchParams.get("platform")?.trim() || "";
    if (plat.toLowerCase() === "all") {
      return addSecurityHeaders(
        NextResponse.redirect(new URL("/services", request.url), 301)
      );
    }
    if (plat) {
      const slug = getSlugForPlatform(plat);
      return addSecurityHeaders(
        NextResponse.redirect(new URL(`/services/${slug}`, request.url), 301)
      );
    }
  }

  const isDashboard = pathname.startsWith("/dashboard");
  const isAdmin = pathname.startsWith("/admin");

  if (isDashboard || isAdmin) {
    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return addSecurityHeaders(NextResponse.redirect(loginUrl), true);
    }

    const payload = await verifySessionToken(token);
    if (!payload) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete(SESSION_COOKIE_NAME);
      return addSecurityHeaders(res, true);
    }

    if (isAdmin && payload.role !== "admin") {
      return addSecurityHeaders(
        NextResponse.redirect(new URL("/dashboard", request.url)),
        true
      );
    }
  }

  return addSecurityHeaders(NextResponse.next(), shouldNoIndex);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
