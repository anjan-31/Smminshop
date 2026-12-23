import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { buildBrandedEmailHtml, sendEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rateLimit";
import { createAuditLog, getGlobalSettings } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { contactSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`contact:${ip}`, 5, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many messages sent. Please try again in a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact submission" },
        { status: 400 }
      );
    }

    let supportEmail = "indsmmshop@gmail.com";
    let siteName = "IndSmm Panel";

    if (isDatabaseConfigured()) {
      const settings = await getGlobalSettings();
      supportEmail = settings.supportEmail || supportEmail;
      siteName = settings.siteName || siteName;

      await createAuditLog({
        actorEmail: parsed.data.email,
        actorRole: "visitor",
        action: "CONTACT_INQUIRY",
        targetType: "Contact",
        details: {
          name: parsed.data.name,
          subject: parsed.data.subject,
          message: parsed.data.message,
        },
        ipAddress: ip,
      });
    }

    await sendEmail(
      {
        to: supportEmail,
        subject: `[Contact Form] ${parsed.data.subject} - from ${parsed.data.name}`,
        html: buildBrandedEmailHtml({
          siteName,
          title: "New Contact Form Inquiry",
          greeting: `From: ${parsed.data.name} (${parsed.data.email})`,
          bodyHtml: `<p><strong>Subject:</strong> ${parsed.data.subject}</p><p>${parsed.data.message.replace(/\n/g, "<br/>")}</p>`,
        }),
      },
      { force: true }
    );

    return NextResponse.json({
      message:
        "Thank you! Your inquiry has been received and our team will reply shortly.",
    });
  } catch (err) {
    console.error("[API:Contact]", err);
    return NextResponse.json(
      { error: "Unable to submit message right now." },
      { status: 500 }
    );
  }
}
