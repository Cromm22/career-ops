import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * @param {{userId: string, role: 'seeker' | 'hiring', email: string}} payload
 * @param {string} secret
 * @returns {string}
 */
export function signSession(payload, secret) {
  const body = Buffer.from(JSON.stringify({
    userId: payload.userId,
    role: payload.role,
    email: payload.email,
    exp: Date.now() + MAX_AGE_MS,
  }), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/**
 * @param {string | undefined} token
 * @param {string} secret
 * @returns {{userId: string, role: 'seeker' | 'hiring', email: string, exp: number} | null}
 */
export function verifySession(token, secret) {
  if (!token || typeof token !== "string") return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload?.userId || (payload.role !== "seeker" && payload.role !== "hiring")) return null;
  if (!Number.isFinite(payload.exp) || payload.exp < Date.now()) return null;
  return payload;
}

export const SESSION_COOKIE = "marketplace_session";
export const SESSION_MAX_AGE_S = Math.floor(MAX_AGE_MS / 1000);
