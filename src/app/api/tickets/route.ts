import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { generateRandomToken } from "@/lib/crypto";
import { createTicketSchema } from "@/lib/validation";
import { createNotification } from "@/lib/wallet";
import { SupportTicket } from "@/models";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const tickets = await SupportTicket.find({ userId: auth.ctx.user._id })
    .sort({ lastMessageAt: -1 })
    .lean();

  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = createTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid ticket fields" },
        { status: 400 }
      );
    }

    const ticketNumber = `TKT-${Date.now()
      .toString(36)
      .toUpperCase()}-${generateRandomToken(2).toUpperCase()}`;

    const ticket = await SupportTicket.create({
      ticketNumber,
      userId: auth.ctx.user._id,
      subject: parsed.data.subject,
      category: parsed.data.category,
      priority: parsed.data.priority,
      relatedOrderId: parsed.data.relatedOrderId,
      status: "open",
      lastMessageAt: new Date(),
      messages: [
        {
          senderId: auth.ctx.user._id,
          senderRole: "user",
          senderName: auth.ctx.user.name,
          message: parsed.data.message,
          createdAt: new Date(),
        },
      ],
    });

    await createNotification({
      userId: auth.ctx.user._id,
      type: "support",
      title: `Support Ticket ${ticketNumber} Opened`,
      message: `We received your support request "${parsed.data.subject}".`,
      link: "/dashboard/tickets",
    });

    return NextResponse.json(
      { ticket, message: `Ticket ${ticketNumber} created.` },
      { status: 201 }
    );
  } catch (err) {
    console.error("[API:Tickets:POST]", err);
    return NextResponse.json(
      { error: "Unable to create support ticket." },
      { status: 500 }
    );
  }
}
