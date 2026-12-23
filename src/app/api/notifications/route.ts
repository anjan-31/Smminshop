import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { isValidObjectId } from "@/lib/utils";
import { Notification } from "@/models";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const notifications = await Notification.find({ userId: auth.ctx.user._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = await req.json();
  if (body?.markAll) {
    await Notification.updateMany(
      { userId: auth.ctx.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    return NextResponse.json({ ok: true });
  }

  if (body?.id && isValidObjectId(String(body.id))) {
    await Notification.findOneAndUpdate(
      { _id: body.id, userId: auth.ctx.user._id },
      { $set: { isRead: true } }
    );
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
