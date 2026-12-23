import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "./db";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "./jwt";
import { IUser, IWallet, User, Wallet } from "@/models";

async function shouldUseSecureCookie(): Promise<boolean> {
  try {
    const hdrs = await headers();
    const proto = hdrs.get("x-forwarded-proto");
    if (proto) {
      return proto.split(",")[0].trim() === "https";
    }
    const host = hdrs.get("host") || "";
    if (
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.startsWith("192.168.")
    ) {
      return false;
    }
  } catch {
    // Fallback to APP_URL check
  }
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "";
  if (appUrl.startsWith("https://")) return true;
  if (appUrl.startsWith("http://")) return false;
  return process.env.VERCEL === "1";
}

export async function setSessionCookie(user: IUser) {
  const token = await signSessionToken({
    sub: user._id.toString(),
    role: user.role,
    sessionVersion: user.sessionVersion ?? 1,
  });

  const cookieStore = await cookies();
  const isSecure = await shouldUseSecureCookie();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function ensureWalletForUser(userId: Types.ObjectId): Promise<IWallet> {
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) {
    wallet = await Wallet.create({
      userId,
      balance: 0,
      currency: "INR",
    });
  }
  return wallet;
}

export interface AuthenticatedContext {
  user: IUser;
  wallet: IWallet;
}

export async function getAuthContext(): Promise<AuthenticatedContext | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    await connectDB();
    const user = await User.findById(payload.sub);
    if (!user) return null;
    if (user.isBlocked) return null;
    if ((user.sessionVersion ?? 1) !== payload.sessionVersion) return null;

    const wallet = await ensureWalletForUser(user._id);
    return { user, wallet };
  } catch {
    return null;
  }
}

export async function requireUser(options?: {
  slidingRefresh?: boolean;
}): Promise<
  | { ok: true; ctx: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  const payload = await verifySessionToken(token);
  if (!payload) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Session expired or invalid" }, { status: 401 }),
    };
  }

  try {
    await connectDB();
  } catch {
    // Return 503 on transient DB outages so active sessions aren't falsely logged out
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Database temporarily unavailable. Please retry." },
        { status: 503 }
      ),
    };
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Account not found" }, { status: 401 }),
    };
  }

  if (user.isBlocked) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: user.blockReason
            ? `Your account has been suspended: ${user.blockReason}`
            : "Your account has been suspended by an administrator.",
        },
        { status: 403 }
      ),
    };
  }

  if ((user.sessionVersion ?? 1) !== payload.sessionVersion) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Session invalidated" }, { status: 401 }),
    };
  }

  // Rolling renewal: refresh 30-day session cookie if less than 20 days left
  if (options?.slidingRefresh && payload.exp) {
    const remainingSec = payload.exp - Math.floor(Date.now() / 1000);
    if (remainingSec < 60 * 60 * 24 * 20) {
      await setSessionCookie(user).catch(() => undefined);
    }
  }

  const wallet = await ensureWalletForUser(user._id);
  return { ok: true, ctx: { user, wallet } };
}

export async function requireAdmin(): Promise<
  | { ok: true; ctx: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireUser();
  if (!auth.ok) return auth;

  if (auth.ctx.user.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Administrator privileges required" },
        { status: 403 }
      ),
    };
  }

  return auth;
}
