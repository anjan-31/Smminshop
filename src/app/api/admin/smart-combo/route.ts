import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import {
  createAuditLog,
  getFreshSmartComboSettings,
  getGlobalSettings,
} from "@/lib/settings";
import {
  getSmartComboApiCredentials,
  resolveSmartComboServices,
} from "@/lib/smartCombo";
import { getClientIp } from "@/lib/utils";
import { adminSmartComboConfigSchema } from "@/lib/validation";
import { AdminSetting, Order, Service } from "@/models";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const settings = await getFreshSmartComboSettings();
    const fresh = await getFreshSmartComboSettings();
    const creds = getSmartComboApiCredentials(fresh);

    const [resolved, comboOptions, igServiceOptions, recentAdminOrders] =
      await Promise.all([
        resolveSmartComboServices(settings).catch(() => null),
        Service.find({ platform: "Combo Offer", status: "active" })
          .select("serviceId name platform comboItems")
          .sort({ sortOrder: 1, serviceId: 1 })
          .lean(),
        Service.find({
          platform: { $in: ["Instagram", "Combo Offer", "Best Service"] },
          status: "active",
          $or: [
            { serviceId: { $in: [5890, 6095, 6290] } },
            { name: /view|like|reel/i },
          ],
        })
          .select(
            "serviceId name minQuantity maxQuantity pricePer1000 providerRatePer1000 providerServiceId"
          )
          .sort({ serviceId: 1 })
          .limit(120)
          .lean(),
        Order.find({
          serviceName: /\[Admin Smart Combo\]/i,
        })
          .sort({ createdAt: -1 })
          .limit(20)
          .select(
            "orderNumber orderCode serviceName publicServiceId link quantity totalPrice status providerOrderId providerSyncError createdAt"
          )
          .lean(),
      ]);

    return NextResponse.json({
      config: {
        smartComboEnabled: settings.smartComboEnabled !== false,
        smartComboSourceServiceId: Number(
          settings.smartComboSourceServiceId || 6290
        ),
        smartComboViewsServiceId: Number(
          settings.smartComboViewsServiceId || 5890
        ),
        smartComboLikesServiceId: Number(
          settings.smartComboLikesServiceId || 6095
        ),
        smartComboViewsBoostPercent: Number(
          settings.smartComboViewsBoostPercent ?? 10
        ),
        smartComboLikesBoostPercent: Number(
          settings.smartComboLikesBoostPercent ?? 10
        ),
        smartComboLikesToViewsRatioPercent: Number(
          settings.smartComboLikesToViewsRatioPercent ?? 10
        ),
        smartComboLegs: Array.isArray(settings.smartComboLegs)
          ? settings.smartComboLegs
          : [],
        smartComboApiProvider: creds.apiProvider,
        smartComboRapidApiHost: creds.rapidApiHost,
        smartComboApifyActorId: creds.apifyActorId,
        hasSmartComboApiKey: Boolean(creds.apiKey),
      },
      resolvedServices: resolved
        ? {
            comboSourceName: resolved.comboService?.name || "Combo Offer",
            views: {
              serviceId: resolved.viewsService.serviceId,
              name: resolved.viewsService.name,
              minQuantity: resolved.viewsService.minQuantity,
              maxQuantity: resolved.viewsService.maxQuantity,
              pricePer1000: resolved.viewsService.pricePer1000,
              providerRatePer1000: resolved.viewsService.providerRatePer1000,
            },
            likes: {
              serviceId: resolved.likesService.serviceId,
              name: resolved.likesService.name,
              minQuantity: resolved.likesService.minQuantity,
              maxQuantity: resolved.likesService.maxQuantity,
              pricePer1000: resolved.likesService.pricePer1000,
              providerRatePer1000: resolved.likesService.providerRatePer1000,
            },
          }
        : null,
      comboOptions,
      igServiceOptions,
      recentAdminOrders,
    });
  } catch (err) {
    console.error("[Admin:SmartCombo:GET]", err);
    return NextResponse.json(
      { error: "Unable to load Smart Combo settings." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = adminSmartComboConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid configuration" },
        { status: 400 }
      );
    }

    const settings = await getGlobalSettings();
    const data = parsed.data;

    const rawSet: Record<string, unknown> = {};
    const scalarFields = [
      "smartComboEnabled",
      "smartComboSourceServiceId",
      "smartComboViewsServiceId",
      "smartComboLikesServiceId",
      "smartComboViewsBoostPercent",
      "smartComboLikesBoostPercent",
      "smartComboLikesToViewsRatioPercent",
      "smartComboLegs",
      "smartComboApiProvider",
    ] as const;

    for (const key of scalarFields) {
      if (data[key] !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (settings as any)[key] = data[key];
        rawSet[key] = data[key];
      }
    }

    if (data.smartComboRapidApiHost !== undefined) {
      const cleanHost =
        data.smartComboRapidApiHost || "instagram-scraper-api2.p.rapidapi.com";
      settings.smartComboRapidApiHost = cleanHost;
      rawSet.smartComboRapidApiHost = cleanHost;
    }
    if (data.smartComboApifyActorId !== undefined) {
      const cleanActor =
        data.smartComboApifyActorId || "apify~instagram-scraper";
      settings.smartComboApifyActorId = cleanActor;
      rawSet.smartComboApifyActorId = cleanActor;
    }
    if (data.smartComboApiKey && data.smartComboApiKey.trim()) {
      const encrypted = encryptSecret(data.smartComboApiKey.trim());
      settings.smartComboApiKeyEncrypted = encrypted;
      rawSet.smartComboApiKeyEncrypted = encrypted;
    }

    await settings.save();
    if (Object.keys(rawSet).length > 0) {
      await AdminSetting.collection.updateOne(
        { key: "global" },
        { $set: rawSet },
        { upsert: true }
      );
    }

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_SMART_COMBO_SETTINGS_UPDATE",
      targetType: "AdminSetting",
      targetId: "global",
      details: {
        updatedKeys: Object.keys(data).filter((k) => k !== "smartComboApiKey"),
        updatedApiKey: Boolean(data.smartComboApiKey?.trim()),
      },
      ipAddress: getClientIp(req.headers),
    });

    const fresh = await getFreshSmartComboSettings();
    const creds = getSmartComboApiCredentials(fresh);
    return NextResponse.json({
      message: "Smart Combo settings saved.",
      hasSmartComboApiKey: Boolean(creds.apiKey),
    });
  } catch (err) {
    console.error("[Admin:SmartCombo:PUT]", err);
    return NextResponse.json(
      { error: "Unable to save Smart Combo configuration." },
      { status: 500 }
    );
  }
}
