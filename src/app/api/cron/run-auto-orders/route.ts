import { NextRequest, NextResponse } from "next/server";
import { processDueAutoOrders } from "@/lib/autoOrders";
import { safeEqual } from "@/lib/crypto";
import { connectDB } from "@/lib/db";

async function handleRun(req: NextRequest) {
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
  const result = await processDueAutoOrders({ limit: 100 });
  return NextResponse.json({ ok: true, ...result });
}

export async function GET(req: NextRequest) {
  return handleRun(req);
}

export async function POST(req: NextRequest) {
  return handleRun(req);
}
