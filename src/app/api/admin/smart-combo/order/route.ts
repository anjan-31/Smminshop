import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { OrderError } from "@/lib/orders";
import { createAuditLog } from "@/lib/settings";
import { placeSmartComboOrders } from "@/lib/smartComboOrders";
import { getClientIp } from "@/lib/utils";
import {
  extractSmartComboOrderItems,
  smartComboOrderSchema,
} from "@/lib/validation";

const adminDispatchSchema = smartComboOrderSchema.and(
  z.object({
    billingMode: z.enum(["free_direct", "wallet"]).default("free_direct"),
  })
);

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = adminDispatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid dispatch request" },
        { status: 400 }
      );
    }

    const items = extractSmartComboOrderItems(parsed.data);
    const result = await placeSmartComboOrders({
      userId: auth.ctx.user._id,
      items,
      billingMode: parsed.data.billingMode,
      allowWhenDisabled: true,
    });

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_SMART_COMBO_DISPATCH",
      targetType: "Order",
      targetId: result.pairs.map((p) => p.viewsOrder.orderCode).join(","),
      details: {
        linksCount: result.pairs.length,
        totalViewsQuantity: result.totalViewsQuantity,
        totalLikesQuantity: result.totalLikesQuantity,
        billingMode: parsed.data.billingMode,
        totalCharged: result.totalCharged,
        totalProviderCost: result.totalProviderCost,
      },
      ipAddress: getClientIp(req.headers),
    });

    const syncErrors = result.pairs.flatMap((p) =>
      [p.viewsOrder.providerSyncError, p.likesOrder.providerSyncError].filter(
        Boolean
      )
    );

    return NextResponse.json(
      {
        message:
          syncErrors.length > 0
            ? `Order recorded with provider notice: ${syncErrors[0]}`
            : `Smart Combo dispatched (${result.pairs.length} link${result.pairs.length > 1 ? "s" : ""} · ${result.totalViewsQuantity.toLocaleString("en-IN")} Views + ${result.totalLikesQuantity.toLocaleString("en-IN")} Likes)!`,
        pairs: result.pairs.map((p) => ({
          link: p.link,
          viewsQuantity: p.viewsQuantity,
          likesQuantity: p.likesQuantity,
          viewsOrderNumber: p.viewsOrder.orderNumber,
          viewsProviderOrderId: p.viewsOrder.providerOrderId || "",
          viewsStatus: p.viewsOrder.status,
          viewsError: p.viewsOrder.providerSyncError || "",
          likesOrderNumber: p.likesOrder.orderNumber,
          likesProviderOrderId: p.likesOrder.providerOrderId || "",
          likesStatus: p.likesOrder.status,
          likesError: p.likesOrder.providerSyncError || "",
        })),
        totalViewsQuantity: result.totalViewsQuantity,
        totalLikesQuantity: result.totalLikesQuantity,
        totalCharged: result.totalCharged,
        totalProviderCost: result.totalProviderCost,
        balanceAfter: result.balanceAfter,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[Admin:SmartCombo:Order]", err);
    return NextResponse.json(
      { error: "Unable to dispatch Admin Smart Combo order." },
      { status: 500 }
    );
  }
}
