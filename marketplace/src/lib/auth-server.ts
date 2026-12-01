import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_MAX_AGE_S, signSession, verifySession } from "./session.mjs";
import type { PublicUser } from "./marketplace-types";
import { findUserById, getOrCreateSecret, loadStore, publicUser } from "./store.mjs";

export type Session = {
  userId: string;
  role: "seeker";
  email: string;
  exp: number;
};

export async function readSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySession(token, getOrCreateSecret());
}

export async function currentUser(): Promise<PublicUser | null> {
  const session = await readSession();
  if (!session) return null;
  const store = await loadStore();
  const user = findUserById(store, session.userId);
  return publicUser(user);
}

export async function requireUser(): Promise<PublicUser> {
  const user = await currentUser();
  if (!user) redirect("/login?next=/seeker");
  return user;
}

export async function writeSessionCookie(user: { id: string; role?: string; email: string }) {
  const token = signSession({ userId: user.id, role: "seeker", email: user.email }, getOrCreateSecret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSessionCookie() {
  (await cookies()).set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}
