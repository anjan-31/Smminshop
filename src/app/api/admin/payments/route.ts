import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { escapeRegex } from "@/lib/utils";
import { Transaction, User } from "@/models";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const type = req.nextUrl.searchParams.get("type")?.trim() || "";
  const status = req.nextUrl.searchParams.get("status")?.trim() || "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const limit = 30;

  const query: Record<string, unknown> = {};
  if (type && type !== "all") query.type = type;
  if (status && status !== "all") query.status = status;

  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    const matchingUsers = await User.find({
      $or: [{ email: rx }, { name: rx }],
    })
      .select("_id")
      .limit(50)
      .lean();
    const userIds = matchingUsers.map((u) => u._id);

    query.$or = [
      { transactionId: rx },
      { razorpayOrderId: rx },
      { razorpayPaymentId: rx },
      { description: rx },
      ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
    ];
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(query)
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(query),
  ]);

  return NextResponse.json({
    transactions,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}
