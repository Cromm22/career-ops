export type UserRole = "seeker";

export type PublicUser = {
  id: string;
  email: string;
  role: UserRole;
  example: boolean;
  createdAt?: string;
};

export type Profile = {
  userId: string;
  fullName: string;
  email?: string;
  cvText: string;
  cvFileName?: string;
  linkedin: string;
  workLocations: string[];
  workModes: string[];
  compFloorUsd: number | null;
  levels: string[];
  prioritize: string[];
  avoid: string[];
  companySizes: string[];
  onboardingStep: number;
  onboardingComplete: boolean;
  tailored?: Record<string, { markdown: string; method: string; at: string; roleTitle?: string; company?: string }>;
  example?: boolean;
  /** @deprecated structured fields kept only as a fallback for matching fixtures */
  headline?: string;
  location?: string;
  summary?: string;
  skills?: string[];
  targetRoles?: string[];
  experience?: Array<{
    employer: string;
    title: string;
    location?: string;
    start?: string;
    end?: string;
    bullets?: string[];
  }>;
};

export type Role = {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  summary: string;
  description: string;
  requirements: string[];
  compensationUsd?: number | null;
  level?: string;
  companySize?: string;
  industry?: string;
  example?: boolean;
  createdAt: string;
};

export type MatchResult = {
  score: number;
  skillFit: number;
  titleFit: number;
  covered: number;
  total: number;
  gaps: { existing: string[]; supportedByResume: string[]; gap: string[] };
  reasons: string[];
  caveats: string[];
  source: string;
  methodology: string;
};
