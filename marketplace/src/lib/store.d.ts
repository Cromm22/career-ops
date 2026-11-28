import type {
  Application,
  Lead,
  Profile,
  PublicUser,
  Role,
  UserRole,
  VettingResult,
} from "./marketplace-types";

export function loadStore(): Promise<{
  users: Array<{ id: string; email: string; role: UserRole; example?: boolean }>;
  profiles: Profile[];
  roles: Role[];
  applications: Application[];
  assessments: unknown[];
}>;
export function authenticate(
  store: unknown,
  email: string,
  password: string,
): { id: string; email: string; role: UserRole } | null;
export function registerUser(input: {
  email: string;
  password: string;
  role: UserRole;
  fullName?: string;
}): Promise<{ ok: false; error: string; user?: undefined } | { ok: true; user: { id: string; email: string; role: UserRole }; error?: undefined }>;
export function findUserById(
  store: unknown,
  id: string,
): { id: string; email: string; role: UserRole; example?: boolean } | null;
export function findProfile(store: unknown, userId: string): Profile | null;
export function emptyProfile(userId: string): Profile;
export function vettingFor(store: unknown, userId: string): VettingResult;
export function listOpenRoles(): Promise<Role[]>;
export function listRolesForHiring(hiringUserId: string): Promise<Role[]>;
export function leadsForRole(roleId: string): Promise<{ role: Role | null; leads: Lead[] }>;
export function applicationsForSeeker(seekerUserId: string): Promise<Array<Application & { role: Role | null }>>;
export function expressInterest(input: {
  seekerUserId: string;
  roleId: string;
  note: string;
}): Promise<{ ok: false; error: string } | { ok: true; application: Application; duplicate?: boolean }>;
export function upsertProfile(userId: string, patch: Partial<Profile> & { example?: boolean; email?: string }): Promise<Profile>;
export function recordAssessment(
  userId: string,
  result: { scorePct: number; passed: boolean; total: number; correct: number },
  subject: string,
): Promise<unknown>;
export function createRole(hiringUserId: string, fields: Record<string, unknown>): Promise<Role>;
export function getOrCreateSecret(): string;
export function publicUser(user: unknown): PublicUser | null;
export function resetStore(): Promise<unknown>;
