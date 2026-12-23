import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { SupportTicket } from "@/models";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const status = req.nextUrl.searchParams.get("status")?.trim() || "";
  const priority = req.nextUrl.searchParams.get("priority")?.trim() || "";

  const query: Record<string, unknown> = {};
  if (status && status !== "all") query.status = status;
  if (priority && priority !== "all") query.priority = priority;

  const tickets = await SupportTicket.find(query)
    .populate("userId", "name email")
    .sort({ lastMessageAt: -1 })
    .limit(60)
    .lean();

  return NextResponse.json({ tickets });
}
