import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { Transaction } from "@/models";

export async function GET(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const type = req.nextUrl.searchParams.get("type")?.trim() || "";
  const status = req.nextUrl.searchParams.get("status")?.trim() || "";
  const limit = Math.min(100, Math.max(1, Number(req.nextUrl.searchParams.get("limit") || 40)));

  const query: Record<string, unknown> = { userId: auth.ctx.user._id };
  if (type && type !== "all") query.type = type;
  if (status && status !== "all") query.status = status;

  const transactions = await Transaction.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return NextResponse.json({
    transactions,
    balance: auth.ctx.wallet.balance,
  });
}
