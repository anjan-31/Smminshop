import { ClientSession, Types } from "mongoose";
import { connectDB, cacheGet, cacheSet } from "./db";
import { AdminSetting, AuditLog, IAdminSetting } from "@/models";

export async function getGlobalSettings(): Promise<IAdminSetting> {
  const cachedSettings = cacheGet<IAdminSetting>("global:settings");
  if (cachedSettings) return cachedSettings;

  await connectDB();
  let settings = await AdminSetting.findOne({ key: "global" });
  if (!settings) {
    settings = await AdminSetting.findOneAndUpdate(
      { key: "global" },
      { $setOnInsert: { key: "global" } },
      { upsert: true, new: true }
    );
  }
  const out = settings!;
  cacheSet("global:settings", out, 60_000);
  return out;
}

/**
 * Load global settings merged with raw MongoDB document fields so newly added
 * schema paths (e.g. Smart Combo keys) are never masked by dev HMR Mongoose schema cache.
 */
export async function getFreshSmartComboSettings(): Promise<IAdminSetting> {
  const settings = await getGlobalSettings();
  const raw = await AdminSetting.collection.findOne({ key: "global" });
  if (!raw) return settings;
  return {
    ...(settings.toObject() as Record<string, unknown>),
    ...raw,
  } as unknown as IAdminSetting;
}

export async function getNextOrderNumber(session?: ClientSession | null): Promise<number> {
  const updated = await AdminSetting.findOneAndUpdate(
    { key: "global" },
    { $inc: { nextOrderNumber: 1 } },
    { upsert: true, new: true, session: session ?? undefined }
  );
  return updated.nextOrderNumber;
}

export async function getNextServiceId(): Promise<number> {
  await connectDB();
  const updated = await AdminSetting.findOneAndUpdate(
    { key: "global" },
    { $inc: { nextServiceId: 1 } },
    { upsert: true, new: true }
  );
  return updated.nextServiceId;
}

export async function createAuditLog(params: {
  actorId?: Types.ObjectId | string | null;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await connectDB();
    await AuditLog.create({
      actorId: params.actorId ?? null,
      actorEmail: params.actorEmail ?? "system",
      actorRole: params.actorRole ?? "system",
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId ?? "",
      details: params.details ?? {},
      ipAddress: params.ipAddress ?? "unknown",
    });
  } catch (err) {
    console.error("[AuditLog] Failed to record audit log:", err);
  }
}
