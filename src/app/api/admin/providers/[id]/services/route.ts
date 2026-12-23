import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { fetchProviderServices } from "@/lib/providerClient";
import { getNextServiceId } from "@/lib/settings";
import { isValidObjectId, roundInr, SUPPORTED_PLATFORMS } from "@/lib/utils";
import { Category, Provider, Service } from "@/models";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid provider ID" }, { status: 400 });
  }

  const provider = await Provider.findById(id);
  if (!provider) {
    return NextResponse.json({ error: "Provider not found" }, { status: 404 });
  }

  try {
    const services = await fetchProviderServices(provider);
    return NextResponse.json({ services });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to fetch services from provider.",
      },
      { status: 502 }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid provider ID" }, { status: 400 });
  }

  const provider = await Provider.findById(id);
  if (!provider) {
    return NextResponse.json({ error: "Provider not found" }, { status: 404 });
  }

  try {
    const { items, markupPercent = 25, categoryId, platform } = await req.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Select at least one remote service to import." },
        { status: 400 }
      );
    }

    const chosenPlatform = SUPPORTED_PLATFORMS.includes(platform)
      ? platform
      : "Other";

    let targetCategory = categoryId
      ? await Category.findById(categoryId)
      : await Category.findOne({ platform: chosenPlatform });

    if (!targetCategory) {
      targetCategory = await Category.create({
        name: `${chosenPlatform} Imported Services`,
        slug: `${chosenPlatform.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`,
        platform: chosenPlatform,
        isActive: true,
      });
    }

    const imported = [];
    for (const item of items.slice(0, 50)) {
      const baseRate = Math.max(0.01, Number(item.rate || 1));
      const sellRate = roundInr(baseRate * (1 + Number(markupPercent) / 100), 2);
      const serviceId = await getNextServiceId();
      const created = await Service.create({
        serviceId,
        name: String(item.name || `Service ${item.service}`).slice(0, 180),
        description: String(item.category || "Imported via provider API"),
        categoryId: targetCategory._id,
        platform: chosenPlatform,
        type: "default",
        minQuantity: Math.max(1, Number(item.min || 10)),
        maxQuantity: Math.max(10, Number(item.max || 100000)),
        pricePer1000: sellRate,
        providerRatePer1000: baseRate,
        estimatedDelivery: "1–6 Hours",
        refillAvailable: Boolean(item.refill),
        cancelAvailable: Boolean(item.cancel),
        status: "active",
        providerId: provider._id,
        providerServiceId: String(item.service),
      });
      imported.push(created);
    }

    return NextResponse.json({
      importedCount: imported.length,
      message: `Imported ${imported.length} service(s) with ${markupPercent}% markup.`,
    });
  } catch (err) {
    console.error("[Admin:Providers:Import]", err);
    return NextResponse.json(
      { error: "Unable to import provider services." },
      { status: 500 }
    );
  }
}
