import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { isValidObjectId } from "@/lib/utils";
import { ticketReplySchema } from "@/lib/validation";
import { SupportTicket } from "@/models";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 });
  }

  const ticket = await SupportTicket.findById(id).lean();
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  if (
    auth.ctx.user.role !== "admin" &&
    ticket.userId.toString() !== auth.ctx.user._id.toString()
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  return NextResponse.json({ ticket });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 });
  }

  const ticket = await SupportTicket.findById(id);
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  if (
    auth.ctx.user.role !== "admin" &&
    ticket.userId.toString() !== auth.ctx.user._id.toString()
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const body = await req.json();

  if (body?.action === "close") {
    ticket.status = "closed";
    await ticket.save();
    return NextResponse.json({ ticket, message: "Ticket closed." });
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
    senderRole: "user",
    senderName: auth.ctx.user.name,
    message: parsed.data.message,
    createdAt: new Date(),
  });
  ticket.status = "customer_reply";
  ticket.lastMessageAt = new Date();
  await ticket.save();

  return NextResponse.json({ ticket, message: "Reply posted." });
}
