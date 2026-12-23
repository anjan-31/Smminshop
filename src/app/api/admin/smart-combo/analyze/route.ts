import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { buildSmartComboBatchPreview } from "@/lib/smartComboOrders";
import {
  extractSmartComboAnalyzeItems,
  smartComboAnalyzeSchema,
} from "@/lib/validation";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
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
      includeAdminMargins: true,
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
    console.error("[Admin:SmartCombo:Analyze]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not analyze Instagram link.",
      },
      { status: 500 }
    );
  }
}
