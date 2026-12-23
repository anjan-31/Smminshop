import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAuditLog } from "@/lib/settings";
import { getClientIp, isValidObjectId, roundInr } from "@/lib/utils";
import { Service } from "@/models";

const bulkSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_status"),
    ids: z.array(z.string()).min(1).max(1500),
    status: z.enum(["active", "paused", "disabled"]),
  }),
  z.object({
    action: z.literal("delete"),
    ids: z.array(z.string()).min(1).max(1500),
  }),
  z.object({
    action: z.literal("adjust_price"),
    ids: z.array(z.string()).min(1).max(1500),
    percentDelta: z.coerce.number().min(-90).max(500),
  }),
]);

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bulk payload" },
        { status: 400 }
      );
    }

    const validIds = parsed.data.ids.filter(isValidObjectId);
    if (validIds.length === 0) {
      return NextResponse.json(
        { error: "No valid service IDs provided." },
        { status: 400 }
      );
    }

    let affected = 0;
    if (parsed.data.action === "set_status") {
      const res = await Service.updateMany(
        { _id: { $in: validIds } },
        { $set: { status: parsed.data.status } }
      );
      affected = res.modifiedCount;
    } else if (parsed.data.action === "delete") {
      const res = await Service.deleteMany({ _id: { $in: validIds } });
      affected = res.deletedCount;
    } else if (parsed.data.action === "adjust_price") {
      const multiplier = 1 + parsed.data.percentDelta / 100;
      const items = await Service.find({ _id: { $in: validIds } })
        .select("_id pricePer1000")
        .lean();
      if (items.length > 0) {
        const ops = items.map((item) => ({
          updateOne: {
            filter: { _id: item._id },
            update: {
              $set: {
                pricePer1000: Math.max(
                  0.01,
                  roundInr(item.pricePer1000 * multiplier, 2)
                ),
              },
            },
          },
        }));
        const bulkRes = await Service.bulkWrite(ops);
        affected = bulkRes.modifiedCount;
      }
    }

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_SERVICES_BULK",
      targetType: "Service",
      details: {
        action: parsed.data.action,
        requestedCount: validIds.length,
        affected,
      },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({
      affected,
      message: `Bulk ${parsed.data.action} applied to ${affected} service(s).`,
    });
  } catch (err) {
    console.error("[Admin:Services:Bulk]", err);
    return NextResponse.json(
      { error: "Bulk service update failed." },
      { status: 500 }
    );
  }
}
