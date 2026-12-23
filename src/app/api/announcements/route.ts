import { NextResponse } from "next/server";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { Announcement } from "@/models";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ announcements: [] });
  }
  try {
    await connectDB();
    const now = new Date();
    const announcements = await Announcement.find({
      isActive: true,
      showFrom: { $lte: now },
      $or: [{ showUntil: null }, { showUntil: { $gte: now } }],
    })
      .sort({ showFrom: -1, createdAt: -1 })
      .limit(10)
      .lean();

    return NextResponse.json({
      announcements: announcements.map((a) => ({
        _id: a._id.toString(),
        title: a.title,
        message: a.message,
        link: a.link || "",
        isActive: a.isActive,
        showFrom: a.showFrom,
        showUntil: a.showUntil,
        createdAt: a.createdAt,
      })),
    });
  } catch {
    return NextResponse.json({ announcements: [] });
  }
}
