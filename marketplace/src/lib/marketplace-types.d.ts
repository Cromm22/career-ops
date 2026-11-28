export type UserRole = "seeker" | "hiring";

export type PublicUser = {
  id: string;
  email: string;
  role: UserRole;
  example: boolean;
  createdAt?: string;
};

export type Experience = {
  employer: string;
  title: string;
  location?: string;
  start?: string;
  end?: string;
  bullets?: string[];
};

export type Profile = {
  userId: string;
  fullName: string;
  email?: string;
  headline: string;
  location: string;
  summary: string;
  skills: string[];
  targetRoles: string[];
  linkedin: string;
  github: string;
  experience: Experience[];
  example?: boolean;
};

export type Role = {
  id: string;
  hiringUserId: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  summary: string;
  description: string;
  requirements: string[];
  example?: boolean;
  createdAt: string;
};

export type Application = {
  id: string;
  seekerUserId: string;
  roleId: string;
  hiringUserId: string;
  note: string;
  status: string;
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

export type VettingResult = {
  vetted: boolean;
  score: number;
  max: number;
  methodology: string;
  checks: Array<{
    id: string;
    label: string;
    passed: boolean;
    required: boolean;
    detail: string;
    honestNote: string;
  }>;
};

export type Lead = {
  user: PublicUser;
  profile: Profile;
  vetting: VettingResult;
  match: MatchResult;
  application: Application | null;
};
