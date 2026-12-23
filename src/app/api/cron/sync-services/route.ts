import { NextRequest, NextResponse } from "next/server";
import { safeEqual } from "@/lib/crypto";
import { connectDB } from "@/lib/db";
import {
  syncDueProvidersIfNeeded,
  syncProviderCatalog,
} from "@/lib/providerServiceSync";
import { Provider } from "@/models";

export const maxDuration = 60;

async function handleServiceSync(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token || !safeEqual(token, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const force = req.nextUrl.searchParams.get("force") === "true";

  if (force) {
    const providers = await Provider.find({
      isActive: true,
      autoSyncServices: true,
    });
    const results = [];
    for (const provider of providers) {
      results.push(await syncProviderCatalog(provider));
    }
    return NextResponse.json({ ok: true, mode: "forced", synced: results });
  }

  const results = await syncDueProvidersIfNeeded();
  return NextResponse.json({ ok: true, mode: "due-check", synced: results });
}

export async function GET(req: NextRequest) {
  return handleServiceSync(req);
}

export async function POST(req: NextRequest) {
  return handleServiceSync(req);
}
