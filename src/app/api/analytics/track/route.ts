import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/utils";
import { TrafficEvent } from "@/models";

function parseUserAgent(ua: string): {
  deviceType: "mobile" | "tablet" | "desktop";
  browser: string;
  os: string;
} {
  const lower = ua.toLowerCase();
  const deviceType: "mobile" | "tablet" | "desktop" = /ipad|tablet/.test(lower)
    ? "tablet"
    : /mobile|iphone|android/.test(lower)
      ? "mobile"
      : "desktop";

  let browser = "Other";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("opr/") || lower.includes("opera")) browser = "Opera";
  else if (lower.includes("chrome") && !lower.includes("edg")) browser = "Chrome";
  else if (lower.includes("safari") && !lower.includes("chrome")) browser = "Safari";
  else if (lower.includes("firefox")) browser = "Firefox";

  let os = "Other";
  if (lower.includes("android")) os = "Android";
  else if (lower.includes("iphone") || lower.includes("ipad")) os = "iOS";
  else if (lower.includes("windows")) os = "Windows";
  else if (lower.includes("mac os")) os = "macOS";
  else if (lower.includes("linux")) os = "Linux";

  return { deviceType, browser, os };
}

function normalizeReferrer(rawRef: string): string {
  const trimmed = rawRef.trim();
  if (!trimmed) return "Direct";
  try {
    const host = new URL(trimmed).hostname.replace(/^www\./, "");
    if (!host || host.includes("indsmm.shop") || host.includes("localhost")) {
      return "Direct";
    }
    return host.slice(0, 120);
  } catch {
    return "Direct";
  }
}

export async function POST(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true });
  }

  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`traffic:${ip}`, 90, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const rawPath = typeof body?.path === "string" ? body.path.trim() : "/";
    const cleanPath = (rawPath.startsWith("/") ? rawPath : `/${rawPath}`).slice(
      0,
      300
    );

    if (cleanPath.startsWith("/admin") || cleanPath.startsWith("/api")) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const ua = req.headers.get("user-agent") || "";
    const { deviceType, browser, os } = parseUserAgent(ua);
    const referrer = normalizeReferrer(
      typeof body?.referrer === "string"
        ? body.referrer
        : req.headers.get("referer") || ""
    );

    const country = (
      req.headers.get("x-vercel-ip-country") || "IN"
    ).toUpperCase();
    const rawCity = req.headers.get("x-vercel-ip-city") || "";
    let city = "Unknown";
    if (rawCity) {
      try {
        city = decodeURIComponent(rawCity).slice(0, 80);
      } catch {
        city = rawCity.slice(0, 80);
      }
    }

    const sessionId =
      typeof body?.sessionId === "string" && body.sessionId.trim()
        ? body.sessionId.trim().slice(0, 80)
        : `sess_${ip}`;
    const visitorId =
      typeof body?.visitorId === "string" && body.visitorId.trim()
        ? body.visitorId.trim().slice(0, 80)
        : `vis_${ip}`;

    await connectDB();
    const authRes = await requireUser().catch(() => null);

    await TrafficEvent.create({
      sessionId,
      visitorId,
      userId: authRes && authRes.ok ? authRes.ctx.user._id : null,
      path: cleanPath,
      referrer,
      deviceType,
      browser,
      os,
      country,
      city,
      ipAddress: ip,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
