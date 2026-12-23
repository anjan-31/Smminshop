import mongoose, { ClientSession } from "mongoose";

declare global {
  var mongooseCache:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

const cached = globalThis.mongooseCache ?? {
  conn: null,
  promise: null,
};

globalThis.mongooseCache = cached;

/** Simple in-memory request-ish cache with TTL to avoid repeated MongoDB hits. */
const memCache = new Map<string, { value: unknown; expires: number }>();

export function cacheGet<T>(key: string): T | null {
  const entry = memCache.get(key);
  if (!entry || Date.now() > entry.expires) {
    memCache.delete(key);
    return null;
  }
  return entry.value as T;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  memCache.set(key, { value, expires: Date.now() + ttlMs });
}

export function cacheDel(key: string): void {
  memCache.delete(key);
}

// Enforce strict schema paths; user inputs are validated via Zod & escaped before querying
mongoose.set("strictQuery", true);

export function isDatabaseConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim() || "";
  return Boolean(uri.length > 0 && !uri.includes("<db_password>"));
}

export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.includes("<db_password>")) {
    throw new Error(
      "MONGODB_URI is not configured: replace <db_password> in .env.local with your MongoDB Atlas user password."
    );
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 3000,
      })
      .then((m) => m)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

/**
 * Executes a callback inside a MongoDB ACID transaction when connected to a
 * replica set (such as MongoDB Atlas). Falls back cleanly to running without a
 * session when executed against a standalone MongoDB instance during local dev.
 */
export async function withOptionalTransaction<T>(
  fn: (session: ClientSession | null) => Promise<T>
): Promise<T> {
  const conn = await connectDB();
  let session: ClientSession | null = null;

  try {
    session = await conn.startSession();
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    // Standalone MongoDB instances don't support multi-document transactions
    if (
      message.includes("Transaction numbers are only allowed on a replica set") ||
      message.includes("sessions are not supported")
    ) {
      return fn(null);
    }
    throw err;
  } finally {
    if (session) {
      await session.endSession().catch(() => undefined);
    }
  }
}
