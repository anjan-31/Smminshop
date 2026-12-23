import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  Category,
  Coupon,
  InstagramFollowClaim,
  Order,
  Provider,
  Service,
  SupportTicket,
  TrafficEvent,
  Transaction,
  User,
  Wallet,
  YoutubeSubscribeClaim,
} from "@/models";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    blockedUsers,
    verifiedUsers,
    walletBalanceAgg,
    totalServices,
    activeServices,
    totalCategories,
    totalProviders,
    activeProviders,
    providerBalanceAgg,
    totalOrders,
    completedOrders,
    pendingOrders,
    openTickets,
    activeCoupons,
    instagramClaimsCount,
    youtubeClaimsCount,
    activeVisitors5mList,
    trafficViews24h,
    orderRevenueAgg,
    depositRevenueAgg,
    recentOrders,
    recentTransactions,
    dailyAgg,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ isBlocked: true }),
    User.countDocuments({ isVerified: true }),
    Wallet.aggregate([{ $group: { _id: null, total: { $sum: "$balance" } } }]),
    Service.countDocuments({}),
    Service.countDocuments({ status: "active" }),
    Category.countDocuments({}),
    Provider.countDocuments({}),
    Provider.countDocuments({ isActive: true }),
    Provider.aggregate([{ $group: { _id: null, total: { $sum: "$balance" } } }]),
    Order.countDocuments({}),
    Order.countDocuments({ status: "Completed" }),
    Order.countDocuments({
      status: { $in: ["Pending", "Processing", "In Progress"] },
    }),
    SupportTicket.countDocuments({ status: { $ne: "closed" } }),
    Coupon.countDocuments({ isActive: true }),
    InstagramFollowClaim.countDocuments({ status: "claimed" }),
    YoutubeSubscribeClaim.countDocuments({ status: "claimed" }),
    TrafficEvent.distinct("visitorId", { createdAt: { $gte: fiveMinAgo } }),
    TrafficEvent.countDocuments({ createdAt: { $gte: twentyFourHoursAgo } }),
    Order.aggregate([
      { $match: { status: { $nin: ["Cancelled", "Refunded"] } } },
      { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]),
    Transaction.aggregate([
      { $match: { type: "deposit", status: "completed" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Order.find({})
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Transaction.find({})
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: fourteenDaysAgo },
          status: { $nin: ["Cancelled", "Refunded"] },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          orders: { $sum: 1 },
          revenue: { $sum: "$totalPrice" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const aggMap = new Map(
    dailyAgg.map((d: { _id: string; orders: number; revenue: number }) => [
      d._id,
      d,
    ])
  );
  const chartSeries = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(fourteenDaysAgo);
    d.setDate(fourteenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const entry = aggMap.get(key);
    chartSeries.push({
      date: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      orders: entry?.orders ?? 0,
      revenue: Math.round((entry?.revenue ?? 0) * 100) / 100,
    });
  }

  return NextResponse.json({
    stats: {
      totalUsers,
      activeUsers: Math.max(0, totalUsers - blockedUsers),
      blockedUsers,
      verifiedUsers,
      totalWalletBalance:
        Math.round((walletBalanceAgg[0]?.total ?? 0) * 100) / 100,
      totalServices,
      activeServices,
      pausedServices: Math.max(0, totalServices - activeServices),
      totalCategories,
      totalProviders,
      activeProviders,
      totalProviderBalance:
        Math.round((providerBalanceAgg[0]?.total ?? 0) * 100) / 100,
      totalOrders,
      completedOrders,
      pendingOrders,
      openTickets,
      activeCoupons,
      instagramClaimsCount,
      youtubeClaimsCount,
      activeVisitors5m: activeVisitors5mList.length,
      trafficViews24h,
      totalRevenue: Math.round((orderRevenueAgg[0]?.total ?? 0) * 100) / 100,
      totalDeposits: Math.round((depositRevenueAgg[0]?.total ?? 0) * 100) / 100,
    },
    chartSeries,
    recentOrders,
    recentTransactions,
  });
}
