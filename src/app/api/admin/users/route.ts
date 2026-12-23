import { NextRequest, NextResponse } from "next/server";
import { ensureWalletForUser, requireAdmin } from "@/lib/auth";
import { generateReferralCode, hashPassword } from "@/lib/crypto";
import { normalizePhone } from "@/lib/sms";
import { createAuditLog } from "@/lib/settings";
import { escapeRegex, getClientIp } from "@/lib/utils";
import { adminCreateUserSchema } from "@/lib/validation";
import { creditWalletAtomic } from "@/lib/wallet";
import { Order, User, Wallet } from "@/models";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const status = req.nextUrl.searchParams.get("status")?.trim() || "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const limit = 25;

  const query: Record<string, unknown> = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    query.$or = [
      { name: rx },
      { email: rx },
      { phone: rx },
      { referralCode: rx },
    ];
  }
  if (status === "blocked") query.isBlocked = true;
  if (status === "active") query.isBlocked = false;
  if (status === "admin") query.role = "admin";

  const [
    users,
    total,
    totalAllUsers,
    blockedUsers,
    totalWalletAgg,
  ] = await Promise.all([
    User.find(query)
      .select("-passwordHash -verificationTokenHash -resetTokenHash")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(query),
    User.countDocuments({}),
    User.countDocuments({ isBlocked: true }),
    Wallet.aggregate([{ $group: { _id: null, total: { $sum: "$balance" } } }]),
  ]);

  const userIds = users.map((u) => u._id);
  const [wallets, orderCounts] = await Promise.all([
    Wallet.find({ userId: { $in: userIds } }).lean(),
    Order.aggregate([
      { $match: { userId: { $in: userIds } } },
      {
        $group: {
          _id: "$userId",
          count: { $sum: 1 },
          spent: { $sum: "$totalPrice" },
        },
      },
    ]),
  ]);

  const walletMap = new Map(wallets.map((w) => [w.userId.toString(), w]));
  const orderMap = new Map(
    orderCounts.map(
      (o: { _id: { toString(): string }; count: number; spent: number }) => [
        o._id.toString(),
        o,
      ]
    )
  );

  const enriched = users.map((u) => {
    const uid = u._id.toString();
    const w = walletMap.get(uid);
    const ord = orderMap.get(uid);
    return {
      ...u,
      walletBalance: w?.balance ?? 0,
      totalDeposited: w?.totalDeposited ?? 0,
      orderCount: ord?.count ?? 0,
      totalSpent: ord?.spent ?? 0,
    };
  });

  return NextResponse.json({
    users: enriched,
    summary: {
      totalUsers: totalAllUsers,
      activeUsers: Math.max(0, totalAllUsers - blockedUsers),
      blockedUsers,
      totalWalletBalance:
        Math.round((totalWalletAgg[0]?.total ?? 0) * 100) / 100,
    },
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = adminCreateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid user fields" },
        { status: 400 }
      );
    }

    const { name, email, phone, password, role, initialBalance } = parsed.data;
    const normalizedPhone = phone ? normalizePhone(phone) : undefined;
    if (phone && !normalizedPhone) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian or international mobile number." },
        { status: 400 }
      );
    }

    const existing = await User.findOne({
      $or: [
        { email },
        ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
      ],
    });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email or mobile number already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      ...(normalizedPhone
        ? { phone: normalizedPhone, phoneVerified: true }
        : {}),
      passwordHash,
      role,
      isVerified: true,
      isBlocked: false,
      referralCode: generateReferralCode(name),
    });

    await ensureWalletForUser(user._id);

    if (initialBalance > 0) {
      await creditWalletAtomic({
        userId: user._id,
        amount: initialBalance,
        type: "admin_credit",
        paymentMethod: "admin",
        description: "Initial balance credited by administrator",
        createdByAdminId: auth.ctx.user._id,
      });
    }

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_USER_CREATE",
      targetType: "User",
      targetId: user._id.toString(),
      details: { email: user.email, role: user.role, initialBalance },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json(
      {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        message: `User ${user.email} created successfully.`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Admin:Users:POST]", err);
    return NextResponse.json(
      { error: "Unable to create user." },
      { status: 500 }
    );
  }
}
