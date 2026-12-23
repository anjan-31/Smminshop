import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { requireAdmin } from "@/lib/auth";
import { isValidObjectId } from "@/lib/utils";
import { ticketReplySchema } from "@/lib/validation";
import { createNotification } from "@/lib/wallet";
import { SupportTicket } from "@/models";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 });
  }

  const ticket = await SupportTicket.findById(id);
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  const body = await req.json();

  if (body?.statusOnly) {
    if (["open", "answered", "customer_reply", "closed"].includes(body.status)) {
      ticket.status = body.status;
    }
    if (["low", "medium", "high", "urgent"].includes(body.priority)) {
      ticket.priority = body.priority;
    }
    await ticket.save();
    return NextResponse.json({ ticket });
  }

  const parsed = ticketReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reply" },
      { status: 400 }
    );
  }

  ticket.messages.push({
    senderId: auth.ctx.user._id,
    senderRole: "admin",
    senderName: auth.ctx.user.name,
    message: parsed.data.message,
    createdAt: new Date(),
  });
  ticket.status = parsed.data.status || "answered";
  ticket.lastMessageAt = new Date();
  await ticket.save();

  await createNotification({
    userId: ticket.userId as Types.ObjectId,
    type: "support",
    title: `Support Reply on ${ticket.ticketNumber}`,
    message: `Our support team replied to "${ticket.subject}".`,
    link: "/dashboard/tickets",
    sendEmailToo: true,
  });

  return NextResponse.json({ ticket, message: "Admin reply sent." });
}
