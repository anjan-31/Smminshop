import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "indsmm_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days persistent login

export interface SessionPayload {
  sub: string;
  role: "user" | "admin";
  sessionVersion: number;
  exp?: number;
}

function getSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET?.trim() ||
    (process.env.NODE_ENV !== "production"
      ? "indsmm-dev-fallback-jwt-secret-change-me"
      : "");
  if (!secret) {
    throw new Error("JWT_SECRET environment variable must be set.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    role: payload.role,
    sv: payload.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub) return null;
    const role = payload.role === "admin" ? "admin" : "user";
    const sessionVersion = typeof payload.sv === "number" ? payload.sv : 1;
    return {
      sub: payload.sub,
      role,
      sessionVersion,
      exp: typeof payload.exp === "number" ? payload.exp : undefined,
    };
  } catch {
    return null;
  }
}
