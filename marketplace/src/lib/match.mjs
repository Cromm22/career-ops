/**
 * Role↔candidate matching that calls career-ops core classifiers.
 *
 * Reuses:
 *   - extractJdSkills() / classifySkillGaps() from jd-skill-gap.mjs
 *   - extractSkills() from skill-extract.mjs (fallback when a posting has no
 *     recognized Requirements section)
 *
 * This is a zero-LLM skill-overlap score, not the A–F evaluation in
 * modes/oferta.md (that path needs an AI CLI and a full report). The UI must
 * say so whenever a number is shown.
 */

import { classifySkillGaps, extractJdSkills } from "../../../jd-skill-gap.mjs";
import { extractSkills } from "../../../skill-extract.mjs";
import { profileToCvMarkdown, roleToJdText } from "./profile-cv.mjs";

/**
 * @param {string} a
 * @param {string} b
 * @returns {number} 0–1 token overlap of the shorter into the longer
 */
export function titleOverlap(a, b) {
  const tokens = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9+#]+/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP.has(t));
  const left = new Set(tokens(a));
  const right = tokens(b);
  if (left.size === 0 || right.length === 0) return 0;
  let hit = 0;
  for (const t of right) if (left.has(t)) hit += 1;
  return hit / Math.max(right.length, 1);
}

const STOP = new Set([
  "the", "and", "for", "with", "senior", "staff", "lead", "principal",
  "junior", "intern", "role", "jobs", "job",
]);

/**
 * Best overlap between a job title and the candidate's target-role list.
 * @param {string} title
 * @param {string[] | undefined} targetRoles
 * @returns {{score: number, matched: string | null}}
 */
export function bestTitleOverlap(title, targetRoles) {
  const targets = Array.isArray(targetRoles) ? targetRoles : [];
  let best = { score: 0, matched: null };
  for (const target of targets) {
    const score = Math.max(titleOverlap(title, target), titleOverlap(target, title));
    if (score > best.score) best = { score, matched: target };
  }
  return best;
}

/**
 * @param {object} profile
 * @param {object} role
 * @returns {{
 *   score: number,
 *   skillFit: number,
 *   titleFit: number,
 *   covered: number,
 *   total: number,
 *   gaps: {existing: string[], supportedByResume: string[], gap: string[]},
 *   reasons: string[],
 *   caveats: string[],
 *   source: 'requirements-section' | 'whole-posting' | 'title-only',
 *   methodology: string
 * }}
 */
/**
 * Prefer the uploaded CV text. Fall back to a structured-profile rendering
 * so older records and unit fixtures still classify.
 * @param {object} profile
 * @returns {string}
 */
export function cvTextForProfile(profile) {
  const raw = String(profile?.cvText || "").trim();
  if (raw) return raw.endsWith("\n") ? raw : `${raw}\n`;
  return profileToCvMarkdown(profile);
}

export function matchCandidateToRole(profile, role) {
  const cvText = cvTextForProfile(profile);
  const jdText = roleToJdText(role);
  let jdSkills = extractJdSkills(jdText);
  let source = "requirements-section";
  const caveats = [];

  if (jdSkills.length === 0) {
    jdSkills = [...extractSkills(jdText)];
    source = jdSkills.length > 0 ? "whole-posting" : "title-only";
    if (source === "whole-posting") {
      caveats.push(
        "No Requirements section was recognized, so skills were taken from the whole posting. This is weaker signal than a structured requirements list.",
      );
    } else {
      caveats.push(
        "No skills could be extracted from this posting. The number below is title/target-role overlap only.",
      );
    }
  }

  const gaps = jdSkills.length > 0
    ? classifySkillGaps(jdSkills, cvText)
    : { existing: [], supportedByResume: [], gap: [] };

  const covered = gaps.existing.length + gaps.supportedByResume.length;
  const total = jdSkills.length;
  const skillFit = total > 0 ? covered / total : 0;
  const titleTargets = [
    ...(Array.isArray(profile?.targetRoles) ? profile.targetRoles : []),
    ...(Array.isArray(profile?.levels) ? profile.levels : []),
  ];
  const title = bestTitleOverlap(role?.title, titleTargets);

  // 1.0–5.0, same band career-ops uses, but this is overlap — not Block A–F.
  let score = 1 + skillFit * 3.4 + Math.min(title.score, 1) * 0.6;
  if (source === "title-only") score = 1 + Math.min(title.score, 1) * 1.5;
  score = Math.round(Math.min(5, Math.max(1, score)) * 10) / 10;

  const reasons = [];
  for (const skill of gaps.existing) reasons.push(`Named skill: ${skill}`);
  for (const skill of gaps.supportedByResume) reasons.push(`Supported in work history: ${skill}`);
  if (title.matched && title.score >= 0.3) {
    reasons.push(`Target role overlap with “${title.matched}”`);
  }
  if (profile?.location && role?.location && samePlace(profile.location, role.location)) {
    reasons.push(`Location overlap: ${profile.location}`);
  }
  if (reasons.length === 0) {
    reasons.push("No overlapping named skills were found against this posting.");
  }

  return {
    score,
    skillFit,
    titleFit: title.score,
    covered,
    total,
    gaps,
    reasons,
    caveats,
    source,
    methodology:
      "Skill-overlap from named skills in the uploaded CV (zero-LLM). " +
      "Not a guessed match percentage and not a full scored evaluation.",
  };
}

function samePlace(a, b) {
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const left = norm(a);
  const right = norm(b);
  if (!left || !right) return false;
  return left.includes(right) || right.includes(left);
}
