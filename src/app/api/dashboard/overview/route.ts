import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { Order, SupportTicket, Transaction } from "@/models";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user, wallet } = auth.ctx;
  const userId = user._id;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalOrders,
    completedOrders,
    pendingOrders,
    openTickets,
    recentOrders,
    recentTransactions,
    dailyAgg,
  ] = await Promise.all([
    Order.countDocuments({ userId }),
    Order.countDocuments({ userId, status: "Completed" }),
    Order.countDocuments({
      userId,
      status: { $in: ["Pending", "Processing", "In Progress"] },
    }),
    SupportTicket.countDocuments({ userId, status: { $ne: "closed" } }),
    Order.find({ userId })
      .sort({ createdAt: -1 })
      .limit(6)
      .select(
        "orderNumber orderCode serviceName platform quantity totalPrice status createdAt"
      )
      .lean(),
    Transaction.find({ userId })
      .sort({ createdAt: -1 })
      .limit(6)
      .select(
        "transactionId type amount bonusAmount paymentMethod status description createdAt"
      )
      .lean(),
    Order.aggregate([
      { $match: { userId, createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          orders: { $sum: 1 },
          spend: { $sum: "$totalPrice" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const aggMap = new Map(
    dailyAgg.map((d: { _id: string; orders: number; spend: number }) => [
      d._id,
      d,
    ])
  );

  const chartSeries = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
    const entry = aggMap.get(key);
    chartSeries.push({
      date: label,
      orders: entry?.orders ?? 0,
      spend: Math.round((entry?.spend ?? 0) * 100) / 100,
    });
  }

  return NextResponse.json({
    wallet: {
      balance: wallet.balance,
      currency: wallet.currency,
      totalDeposited: wallet.totalDeposited,
      totalSpent: wallet.totalSpent,
      totalRefunded: wallet.totalRefunded,
    },
    stats: {
      totalOrders,
      completedOrders,
      pendingOrders,
      openTickets,
    },
    chartSeries,
    recentOrders,
    recentTransactions,
  });
}
