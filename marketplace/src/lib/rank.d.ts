import type { MatchResult, Profile, Role } from "./marketplace-types";

export type RankedRole = {
  role: Role;
  match: MatchResult;
  score: number;
  rank: number;
  reasons: string[];
  filtered: boolean;
  filterReason: string | null;
};

export function inferRoleLevel(role: Role | { title?: string; level?: string }): string | null;
export function normalizeRoleSize(roleSize: string | undefined): string | null;
export function firstTagHit(tags: string[] | undefined, haystacks: Array<string | undefined>): string | null;
export function scoreRoleForSeeker(profile: Profile, role: Role): RankedRole;
export function rankRolesForSeeker(profile: Profile, roles: Role[]): RankedRole[];
