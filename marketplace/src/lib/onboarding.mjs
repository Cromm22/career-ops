/** Guided seeker onboarding — one question per step. */

export const STEP_COUNT = 8;

export const LEVELS = Object.freeze([
  { id: "senior", label: "Senior" },
  { id: "staff-principal", label: "Staff/Principal" },
  { id: "manager", label: "Manager" },
  { id: "senior-manager", label: "Senior Manager" },
  { id: "director", label: "Director" },
  { id: "vp", label: "VP" },
]);

export const COMPANY_SIZES = Object.freeze([
  { id: "startup-lt-50", label: "startup <50" },
  { id: "50-500", label: "50-500" },
  { id: "500-5k", label: "500-5k" },
  { id: "5k-plus", label: "5k+" },
]);

export const WORK_MODES = Object.freeze([
  { id: "remote", label: "Remote" },
  { id: "hybrid", label: "Hybrid" },
  { id: "onsite", label: "On-site" },
]);

export const STEP_TITLES = Object.freeze([
  "Upload Resume",
  "LinkedIn",
  "Where are you open to working?",
  "What is your total comp floor?",
  "Which levels should I target?",
  "Any companies or industries you want me to prioritize?",
  "Any companies or industries you want me to avoid?",
  "What size of company do you prefer?",
]);

const LINKEDIN_IN_RE = /^https?:\/\/([\w-]+\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+\/?$/i;

/**
 * @param {string | undefined} url
 * @returns {boolean}
 */
export function looksLikeLinkedInProfile(url) {
  if (!url) return false;
  return LINKEDIN_IN_RE.test(String(url).trim());
}

/**
 * @param {string | undefined} value
 * @returns {string[]}
 */
export function parseTags(value) {
  return String(value || "")
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * @param {string} id
 * @returns {string}
 */
export function levelLabel(id) {
  return LEVELS.find((l) => l.id === id)?.label || id;
}

/**
 * @param {string} id
 * @returns {string}
 */
export function sizeLabel(id) {
  return COMPANY_SIZES.find((s) => s.id === id)?.label || id;
}

/**
 * @param {object | null | undefined} profile
 * @returns {boolean}
 */
export function onboardingComplete(profile) {
  if (!profile) return false;
  return Boolean(profile.onboardingComplete) && String(profile.cvText || "").trim().length > 40;
}

/**
 * @param {object | null | undefined} profile
 * @returns {number}
 */
export function nextOnboardingStep(profile) {
  if (onboardingComplete(profile)) return STEP_COUNT;
  const step = Number(profile?.onboardingStep) || 1;
  return Math.min(STEP_COUNT, Math.max(1, step));
}
