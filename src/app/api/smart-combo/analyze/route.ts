import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { getFreshSmartComboSettings } from "@/lib/settings";
import { buildSmartComboBatchPreview } from "@/lib/smartComboOrders";
import {
  extractSmartComboAnalyzeItems,
  smartComboAnalyzeSchema,
} from "@/lib/validation";

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const rl = checkRateLimit(`smart-combo-analyze:${auth.ctx.user._id}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many analyze requests. Please wait a minute and retry." },
      { status: 429 }
    );
  }

  try {
    const settings = await getFreshSmartComboSettings();
    if (settings.smartComboEnabled === false) {
      return NextResponse.json(
        { error: "Smart Auto-Combo is currently paused by the administrator." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = smartComboAnalyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid Instagram link" },
        { status: 400 }
      );
    }

    const items = extractSmartComboAnalyzeItems(parsed.data);
    const batch = await buildSmartComboBatchPreview({
      items,
      includeAdminMargins: false,
    });

    if (items.length === 1 && !parsed.data.items) {
      return NextResponse.json({
        ...batch.results[0],
        results: batch.results,
        totals: batch.totals,
      });
    }

    return NextResponse.json(batch);
  } catch (err) {
    console.error("[API:SmartCombo:Analyze]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not analyze Instagram link right now.",
      },
      { status: 500 }
    );
  }
}
