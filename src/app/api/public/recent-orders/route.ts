import { NextResponse } from "next/server";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { Order, TrafficEvent, User } from "@/models";
import { cleanLocationCity, cleanServiceName, diversifyRecentOrders } from "@/lib/recentOrders";

export async function GET() {
  if (!isDatabaseConfigured()) return NextResponse.json({ items: [] });
  try {
    await connectDB();
    const docs = await Order.find({
      status: { $in: ["Pending", "Processing", "In Progress", "Completed", "Partial"] },
    })
      .sort({ createdAt: -1 })
      .limit(300)
      .select("serviceName platform quantity status createdAt userId")
      .lean<
        Array<{
          _id: unknown;
          userId: unknown;
          serviceName: string;
          platform: string;
          quantity?: number;
          status?: string;
          createdAt: Date;
        }>
      >();

    if (docs.length === 0) {
      return NextResponse.json({ items: [] }, { headers: { "Cache-Control": "no-store" } });
    }

    const userIds = [...new Set(docs.map((d) => String(d.userId)))];
    const [users, recentGeoEvents] = await Promise.all([
      User.find({ _id: { $in: userIds } })
        .select("name")
        .lean<Array<{ _id: unknown; name?: string }>>(),
      TrafficEvent.find({
        userId: { $in: userIds },
        city: { $nin: ["", "Unknown"] },
      })
        .sort({ createdAt: -1 })
        .limit(300)
        .select("userId city")
        .lean<Array<{ userId: unknown; city?: string }>>(),
    ]);

    const nameMap = new Map(users.map((u) => [String(u._id), u.name]));
    const cityMap = new Map<string, string>();
    for (const ev of recentGeoEvents) {
      const uid = String(ev.userId);
      const city = cleanLocationCity(ev.city);
      if (city && !cityMap.has(uid)) {
        cityMap.set(uid, city);
      }
    }

    const normalized = docs.map((d) => {
      const uid = String(d.userId);
      const fullName = String(nameMap.get(uid) || "Creator");
      const firstName = fullName.trim().split(/\s+/)[0] || "Creator";
      return {
        id: String(d._id),
        userId: uid,
        firstName,
        city: cityMap.get(uid) || "",
        platform: d.platform,
        service: cleanServiceName(d.serviceName),
        quantity: Number(d.quantity) || 1,
        status: d.status ?? "Pending",
        createdAt: d.createdAt,
      };
    });

    const diversified = diversifyRecentOrders(normalized, 24).map((item) => ({
      id: item.id,
      firstName: item.firstName,
      city: item.city,
      platform: item.platform,
      service: item.service,
      quantity: item.quantity,
      status: item.status,
      createdAt: item.createdAt,
    }));

    return NextResponse.json(
      { items: diversified },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ items: [] });
  }
}
