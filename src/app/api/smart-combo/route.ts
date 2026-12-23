import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getFreshSmartComboSettings } from "@/lib/settings";
import {
  getSmartComboApiCredentials,
  resolveSmartComboServices,
} from "@/lib/smartCombo";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const settings = await getFreshSmartComboSettings();
    const [{ comboService, viewsService, likesService }, creds] =
      await Promise.all([
        resolveSmartComboServices(settings),
        Promise.resolve(getSmartComboApiCredentials(settings)),
      ]);

    return NextResponse.json({
      enabled: settings.smartComboEnabled !== false,
      hasAutoAnalyzerApi:
        creds.apiProvider === "meta_business_discovery" ||
        (creds.apiProvider !== "manual" && Boolean(creds.apiKey)),
      comboSourceName: comboService?.name || "5K Views + 50 Likes Combo Offer",
      rules: {
        viewsBoostPercent: Number(settings.smartComboViewsBoostPercent ?? 10),
        likesBoostPercent: Number(settings.smartComboLikesBoostPercent ?? 10),
        likesToViewsRatioPercent: Number(
          settings.smartComboLikesToViewsRatioPercent ?? 10
        ),
      },
      services: {
        views: {
          serviceId: viewsService.serviceId,
          name: viewsService.name,
          minQuantity: viewsService.minQuantity,
          maxQuantity: viewsService.maxQuantity,
          pricePer1000: viewsService.pricePer1000,
        },
        likes: {
          serviceId: likesService.serviceId,
          name: likesService.name,
          minQuantity: likesService.minQuantity,
          maxQuantity: likesService.maxQuantity,
          pricePer1000: likesService.pricePer1000,
        },
      },
    });
  } catch (err) {
    console.error("[API:SmartCombo:GET]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Smart Combo services are not configured right now.",
      },
      { status: 503 }
    );
  }
}
