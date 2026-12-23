import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAuditLog } from "@/lib/settings";
import { getClientIp } from "@/lib/utils";
import { categorySchema } from "@/lib/validation";
import { Category } from "@/models";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const categories = await Category.find({})
    .sort({ sortOrder: 1, name: 1 })
    .lean();
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category data" },
        { status: 400 }
      );
    }

    const baseSlug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const existing = await Category.findOne({ slug: baseSlug });
    const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const category = await Category.create({
      ...parsed.data,
      slug,
    });

    await createAuditLog({
      actorId: auth.ctx.user._id,
      actorEmail: auth.ctx.user.email,
      actorRole: auth.ctx.user.role,
      action: "ADMIN_CATEGORY_CREATE",
      targetType: "Category",
      targetId: category._id.toString(),
      details: { name: category.name, platform: category.platform },
      ipAddress: getClientIp(req.headers),
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("[Admin:Categories:POST]", err);
    return NextResponse.json(
      { error: "Unable to create category." },
      { status: 500 }
    );
  }
}
