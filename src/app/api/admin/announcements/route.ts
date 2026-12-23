import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Announcement } from "@/models";
import { createAuditLog } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { z } from "zod";

const announcementSchema = z.object({
  title: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(500),
  link: z.string().trim().max(300).optional().default(""),
  isActive: z.boolean().default(true),
  showFrom: z.string().optional(),
  showUntil: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const announcements = await Announcement.find({})
      .sort({ createdAt: -1 })
      .limit(50)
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
        createdBy: a.createdBy || "",
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
      })),
    });
  } catch {
    return NextResponse.json({ announcements: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const body = await req.json();
    const parsed = announcementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid announcement" },
        { status: 400 }
      );
    }

    const announcement = await Announcement.create({
      ...parsed.data,
      showFrom: parsed.data.showFrom ? new Date(parsed.data.showFrom) : new Date(),
      showUntil:
        parsed.data.showUntil && parsed.data.showUntil !== ""
          ? new Date(parsed.data.showUntil)
          : null,
      createdBy: auth.ctx.user.email || auth.ctx.user._id.toString(),
    });

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_ANNOUNCEMENT_CREATE",
      targetType: "Announcement",
      targetId: announcement._id.toString(),
      details: { title: announcement.title },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({ announcement }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create announcement" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const body = await req.json();
    const { id, ...updates } = body;
    if (!id) {
      return NextResponse.json({ error: "Announcement ID required" }, { status: 400 });
    }

    const parsed = announcementSchema.partial().safeParse(updates);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update" },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.showFrom) updateData.showFrom = new Date(parsed.data.showFrom);
    if (parsed.data.showUntil !== undefined) {
      updateData.showUntil =
        parsed.data.showUntil === "" || parsed.data.showUntil === null
          ? null
          : new Date(parsed.data.showUntil);
    }

    const announcement = await Announcement.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!announcement) {
      return NextResponse.json({ error: "Announcement not found" }, { status: 404 });
    }

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_ANNOUNCEMENT_UPDATE",
      targetType: "Announcement",
      targetId: id,
      details: { title: announcement.title },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({ announcement });
  } catch {
    return NextResponse.json({ error: "Unable to update announcement" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Announcement ID required" }, { status: 400 });
    }

    const announcement = await Announcement.findByIdAndDelete(id);
    if (!announcement) {
      return NextResponse.json({ error: "Announcement not found" }, { status: 404 });
    }

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_ANNOUNCEMENT_DELETE",
      targetType: "Announcement",
      targetId: id,
      details: { title: announcement.title },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({ message: "Announcement deleted" });
  } catch {
    return NextResponse.json({ error: "Unable to delete announcement" }, { status: 500 });
  }
}
