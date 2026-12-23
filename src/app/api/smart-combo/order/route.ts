import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { OrderError } from "@/lib/orders";
import { checkRateLimit } from "@/lib/rateLimit";
import { placeSmartComboOrders } from "@/lib/smartComboOrders";
import {
  extractSmartComboOrderItems,
  smartComboOrderSchema,
} from "@/lib/validation";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const rl = checkRateLimit(`smart-combo-order:${auth.ctx.user._id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many combo orders placed rapidly. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = smartComboOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid Smart Combo request" },
        { status: 400 }
      );
    }

    const items = extractSmartComboOrderItems(parsed.data);
    const result = await placeSmartComboOrders({
      userId: auth.ctx.user._id,
      items,
      billingMode: "wallet",
    });

    return NextResponse.json(
      {
        message:
          result.pairs.length > 1
            ? `${result.pairs.length} Smart Combo sets (${result.totalViewsQuantity.toLocaleString("en-IN")} total Views + ${result.totalLikesQuantity.toLocaleString("en-IN")} total Likes) placed!`
            : `Smart Combo placed (#${result.pairs[0].viewsOrder.orderNumber} & #${result.pairs[0].likesOrder.orderNumber})!`,
        pairs: result.pairs.map((p) => ({
          link: p.link,
          viewsQuantity: p.viewsQuantity,
          likesQuantity: p.likesQuantity,
          viewsOrderNumber: p.viewsOrder.orderNumber,
          viewsStatus: p.viewsOrder.status,
          likesOrderNumber: p.likesOrder.orderNumber,
          likesStatus: p.likesOrder.status,
        })),
        totalViewsQuantity: result.totalViewsQuantity,
        totalLikesQuantity: result.totalLikesQuantity,
        totalCharged: result.totalCharged,
        balanceAfter: result.balanceAfter,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[API:SmartCombo:Order]", err);
    return NextResponse.json(
      { error: "Unable to place Smart Combo order right now." },
      { status: 500 }
    );
  }
}
