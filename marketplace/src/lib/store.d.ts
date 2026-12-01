import type { Profile, PublicUser, Role } from "./marketplace-types";

export function loadStore(): Promise<{
  users: Array<{ id: string; email: string; role: "seeker"; example?: boolean }>;
  profiles: Profile[];
  roles: Role[];
}>;
export function authenticate(
  store: unknown,
  email: string,
  password: string,
): { id: string; email: string; role: "seeker" } | null;
export function registerUser(input: {
  email: string;
  password: string;
  fullName?: string;
}): Promise<{ ok: false; error: string; user?: undefined } | { ok: true; user: { id: string; email: string; role: "seeker" }; error?: undefined }>;
export function findUserById(
  store: unknown,
  id: string,
): { id: string; email: string; role: "seeker"; example?: boolean } | null;
export function findProfile(store: unknown, userId: string): Profile | null;
export function emptyProfile(userId: string): Profile;
export function listOpenRoles(): Promise<Role[]>;
export function upsertProfile(userId: string, patch: Partial<Profile>): Promise<Profile>;
export function saveTailoredDrafts(
  userId: string,
  drafts: Record<string, { markdown: string; method: string; at: string; roleTitle?: string; company?: string }>,
): Promise<Profile>;
export function getOrCreateSecret(): string;
export function publicUser(user: unknown): PublicUser | null;
export function resetStore(): Promise<unknown>;
