import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { createAuditLog } from "@/lib/settings";
import { normalizePhone } from "@/lib/sms";
import { getClientIp } from "@/lib/utils";
import { User } from "@/models";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;
  const rl = checkRateLimit(`auth:phone:${user._id}`, 12, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many mobile number updates. Please wait a few minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const rawPhone = typeof body?.phone === "string" ? body.phone : "";
    const normalized = normalizePhone(rawPhone);

    if (!normalized) {
      return NextResponse.json(
        {
          error:
            "Enter a valid 10-digit Indian mobile number or international number with country code.",
        },
        { status: 400 }
      );
    }

    const existing = await User.findOne({
      phone: normalized,
      _id: { $ne: user._id },
    });
    if (existing) {
      return NextResponse.json(
        {
          error:
            "This mobile number is already registered with another account.",
        },
        { status: 409 }
      );
    }

    user.phone = normalized;
    await user.save();

    await createAuditLog({
      actorId: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "USER_PHONE_SAVED",
      targetType: "User",
      targetId: user._id.toString(),
      details: { phone: normalized },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({
      phone: normalized,
      message: "Mobile number saved successfully!",
    });
  } catch (err) {
    console.error("[Auth:Phone:POST]", err);
    return NextResponse.json(
      { error: "Unable to save mobile number right now." },
      { status: 500 }
    );
  }
}
