import type { MatchResult, Profile, Role } from "./marketplace-types";

export type TailorResult = {
  markdown: string;
  method: "llm" | "deterministic";
  match: MatchResult;
  fallbackNote?: string;
};

export function llmConfigured(): boolean;
export function reorderByRelevance(cvText: string, matchedSkills: string[]): string;
export function tailorResumeDeterministic(profile: Profile, role: Role): TailorResult;
export function tailorResume(profile: Profile, role: Role): Promise<TailorResult>;
