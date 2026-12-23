import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { TrafficEvent } from "@/models";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const now = Date.now();
  const fiveMinAgo = new Date(now - 5 * 60 * 1000);
  const oneHourAgo = new Date(now - 60 * 60 * 1000);
  const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const [
    activeVisitors5mList,
    activePages5m,
    views1h,
    unique1hList,
    views24h,
    unique24hList,
    views7d,
    unique7dList,
    views30d,
    unique30dList,
    hourlyAgg,
    topPages,
    topReferrers,
    byDevice,
    byBrowser,
    byOs,
    topLocations,
    recentHits,
  ] = await Promise.all([
    TrafficEvent.distinct("visitorId", { createdAt: { $gte: fiveMinAgo } }),
    TrafficEvent.aggregate([
      { $match: { createdAt: { $gte: fiveMinAgo } } },
      { $group: { _id: "$path", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    TrafficEvent.countDocuments({ createdAt: { $gte: oneHourAgo } }),
    TrafficEvent.distinct("visitorId", { createdAt: { $gte: oneHourAgo } }),
    TrafficEvent.countDocuments({ createdAt: { $gte: twentyFourHoursAgo } }),
    TrafficEvent.distinct("visitorId", {
      createdAt: { $gte: twentyFourHoursAgo },
    }),
    TrafficEvent.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    TrafficEvent.distinct("visitorId", { createdAt: { $gte: sevenDaysAgo } }),
    TrafficEvent.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    TrafficEvent.distinct("visitorId", { createdAt: { $gte: thirtyDaysAgo } }),
    TrafficEvent.aggregate([
      { $match: { createdAt: { $gte: twentyFourHoursAgo } } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d %H:00", date: "$createdAt" },
          },
          views: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    TrafficEvent.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: "$path",
          views: { $sum: 1 },
          visitors: { $addToSet: "$visitorId" },
        },
      },
      {
        $project: {
          _id: 1,
          views: 1,
          uniqueVisitors: { $size: "$visitors" },
        },
      },
      { $sort: { views: -1 } },
      { $limit: 12 },
    ]),
    TrafficEvent.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: "$referrer", views: { $sum: 1 } } },
      { $sort: { views: -1 } },
      { $limit: 10 },
    ]),
    TrafficEvent.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: "$deviceType", views: { $sum: 1 } } },
      { $sort: { views: -1 } },
    ]),
    TrafficEvent.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: "$browser", views: { $sum: 1 } } },
      { $sort: { views: -1 } },
      { $limit: 6 },
    ]),
    TrafficEvent.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: "$os", views: { $sum: 1 } } },
      { $sort: { views: -1 } },
      { $limit: 6 },
    ]),
    TrafficEvent.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { country: "$country", city: "$city" },
          views: { $sum: 1 },
        },
      },
      { $sort: { views: -1 } },
      { $limit: 10 },
    ]),
    TrafficEvent.find({})
      .select("path referrer deviceType browser os country city createdAt")
      .sort({ createdAt: -1 })
      .limit(25)
      .lean(),
  ]);

  const hourlyMap = new Map(
    hourlyAgg.map((h: { _id: string; views: number }) => [h._id, h.views])
  );
  const hourlySeries = [];
  for (let i = 23; i >= 0; i--) {
    const d = new Date(now - i * 60 * 60 * 1000);
    const key = `${d.toISOString().slice(0, 13).replace("T", " ")}:00`;
    hourlySeries.push({
      date: d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
      views: hourlyMap.get(key) ?? 0,
    });
  }

  return NextResponse.json({
    summary: {
      activeVisitors5m: activeVisitors5mList.length,
      views1h,
      unique1h: unique1hList.length,
      views24h,
      unique24h: unique24hList.length,
      views7d,
      unique7d: unique7dList.length,
      views30d,
      unique30d: unique30dList.length,
    },
    activePages5m,
    hourlySeries,
    topPages,
    topReferrers,
    byDevice,
    byBrowser,
    byOs,
    topLocations,
    recentHits,
  });
}
