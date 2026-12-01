import type { MatchResult, Profile, Role } from "./marketplace-types";

export function matchCandidateToRole(profile: Profile, role: Role): MatchResult;
export function titleOverlap(a: string, b: string): number;
export function cvTextForProfile(profile: Profile | { cvText?: string }): string;
