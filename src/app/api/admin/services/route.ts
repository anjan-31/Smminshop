import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { ensureDefaultCatalogAndSettings } from "@/lib/seedData";
import { createAuditLog, getNextServiceId } from "@/lib/settings";
import { formatInr, getClientIp } from "@/lib/utils";
import { getSlugForPlatform } from "@/lib/platformsSeo";
import { serviceSchema } from "@/lib/validation";
import { Announcement, Service } from "@/models";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const services = await Service.find({})
    .populate("categoryId", "name platform")
    .populate("providerId", "name")
    .sort({ name: 1 })
    .lean();

  return NextResponse.json({ services });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();

    if (body?.action === "seed") {
      await ensureDefaultCatalogAndSettings();
      await createAuditLog({
        actorId: auth.ctx.user._id,
        actorEmail: auth.ctx.user.email,
        actorRole: auth.ctx.user.role,
        action: "ADMIN_CATALOG_SEEDED",
        targetType: "Service",
        ipAddress: getClientIp(req.headers),
      });
      return NextResponse.json({
        message: "Platform categories initialized. Add your services manually or provide your service list.",
      });
    }

    const parsed = serviceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid service fields" },
        { status: 400 }
      );
    }

    if (parsed.data.maxQuantity < parsed.data.minQuantity) {
      return NextResponse.json(
        { error: "Maximum quantity cannot be less than minimum quantity." },
        { status: 400 }
      );
    }

    const serviceId = parsed.data.serviceId || (await getNextServiceId());
    const dup = await Service.findOne({ serviceId });
    if (dup) {
      return NextResponse.json(
        { error: `Service ID ${serviceId} already exists.` },
        { status: 409 }
      );
    }

    const service = await Service.create({
      ...parsed.data,
      serviceId,
      providerId: parsed.data.providerId || null,
    });

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_SERVICE_CREATE",
      targetType: "Service",
      targetId: service._id.toString(),
      details: { serviceId: service.serviceId, name: service.name },
      ipAddress: getClientIp(req.headers),
    });

    // Auto-create a "What's New" announcement for new services
    try {
      await Announcement.create({
        title: `Naya Service: ${service.name}`,
        message: `Service #${service.serviceId} ab available hai — ${service.platform} par ${formatInr(service.pricePer1000)}/1K se shuru.`,
        link: `/services/${getSlugForPlatform(service.platform)}`,
        isActive: true,
        createdBy: auth.ctx.user.email || auth.ctx.user._id.toString(),
      });
    } catch {
      // Non-fatal; announcement creation failure shouldn't block service creation
    }

    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    console.error("[Admin:Services:POST]", err);
    return NextResponse.json(
      { error: "Unable to create service." },
      { status: 500 }
    );
  }
}
