/**
 * Honest candidate vetting for the marketplace MVP.
 *
 * What this is: a machine checklist over fields the candidate typed, plus an
 * optional in-app skills quiz. It reuses career-ops' "never fabricate" stance:
 * a filled LinkedIn URL is not a verified identity, and a work-history entry is
 * not employment verification.
 *
 * What this is not: background checks, LinkedIn OAuth, employer call-backs,
 * a career-ops A–F evaluation (that needs an LLM and a real JD), or a
 * third-party certification.
 */

export const VETTING_REQUIRED_IDS = Object.freeze(["profile-complete", "work-history"]);
export const VETTING_PASS_COUNT = 3;
export const SKILLS_CHECK_PASS_PCT = 70;

const LINKEDIN_IN_RE = /^https?:\/\/([\w-]+\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+\/?$/i;

/**
 * @param {object} profile
 * @returns {{name: boolean, headline: boolean, location: boolean, summary: boolean, skills: boolean, experience: boolean, filled: number, required: number}}
 */
export function completeness(profile) {
  const p = profile && typeof profile === "object" ? profile : {};
  const experience = Array.isArray(p.experience) ? p.experience : [];
  const skills = Array.isArray(p.skills) ? p.skills.map((s) => String(s).trim()).filter(Boolean) : [];
  const fields = {
    name: String(p.fullName || "").trim().length >= 2,
    headline: String(p.headline || "").trim().length >= 8,
    location: String(p.location || "").trim().length >= 2,
    summary: String(p.summary || "").trim().length >= 80,
    skills: skills.length >= 3,
    experience: experience.length >= 1,
  };
  const filled = Object.values(fields).filter(Boolean).length;
  return { ...fields, filled, required: 6 };
}

/**
 * @param {object} profile
 * @returns {{solid: number, total: number}}
 */
export function workHistoryQuality(profile) {
  const experience = Array.isArray(profile?.experience) ? profile.experience : [];
  let solid = 0;
  for (const job of experience) {
    const bullets = Array.isArray(job?.bullets) ? job.bullets.filter((b) => String(b).trim()) : [];
    const ok =
      String(job?.employer || "").trim() &&
      String(job?.title || "").trim() &&
      String(job?.start || "").trim() &&
      bullets.length >= 1;
    if (ok) solid += 1;
  }
  return { solid, total: experience.length };
}

/**
 * @param {string | undefined} url
 * @returns {boolean}
 */
export function looksLikeLinkedInProfile(url) {
  if (!url) return false;
  return LINKEDIN_IN_RE.test(String(url).trim());
}

/**
 * @param {object[] | undefined} assessments
 * @returns {{passed: boolean, bestPct: number | null, subject: string | null}}
 */
export function bestSkillsCheck(assessments) {
  const rows = Array.isArray(assessments) ? assessments : [];
  let best = null;
  for (const row of rows) {
    const pct = Number(row?.scorePct);
    if (!Number.isFinite(pct)) continue;
    if (!best || pct > best.scorePct) best = row;
  }
  if (!best) return { passed: false, bestPct: null, subject: null };
  return {
    passed: best.passed === true && best.scorePct >= SKILLS_CHECK_PASS_PCT,
    bestPct: best.scorePct,
    subject: best.subject || null,
  };
}

/**
 * @param {object} profile
 * @param {object[] | undefined} assessments
 * @returns {{
 *   vetted: boolean,
 *   score: number,
 *   max: number,
 *   checks: Array<{id: string, label: string, passed: boolean, required: boolean, detail: string, honestNote: string}>,
 *   methodology: string
 * }}
 */
export function evaluateVetting(profile, assessments) {
  const complete = completeness(profile);
  const history = workHistoryQuality(profile);
  const linkedin = looksLikeLinkedInProfile(profile?.linkedin);
  const quiz = bestSkillsCheck(assessments);

  const checks = [
    {
      id: "profile-complete",
      label: "Profile completeness",
      required: true,
      passed: complete.filled === complete.required,
      detail: `${complete.filled}/${complete.required} required fields (name, headline, location, 80+ char summary, 3+ skills, 1+ role)`,
      honestNote: "Checked against fields you typed. Completeness is not identity verification.",
    },
    {
      id: "work-history",
      label: "Work history self-attested",
      required: true,
      passed: history.solid >= 1,
      detail: `${history.solid} role(s) with employer, title, start date, and at least one responsibility`,
      honestNote: "Self-attested. This marketplace does not contact employers or confirm employment.",
    },
    {
      id: "linkedin-url",
      label: "LinkedIn URL provided",
      required: false,
      passed: linkedin,
      detail: linkedin ? "URL matches linkedin.com/in/…" : "No LinkedIn profile URL in a recognizable form",
      honestNote: "Format check only. We do not log into LinkedIn or confirm the profile is yours.",
    },
    {
      id: "skills-check",
      label: "Skills check",
      required: false,
      passed: quiz.passed,
      detail: quiz.bestPct == null
        ? "Not taken"
        : `${quiz.passed ? "Passed" : "Below threshold"} at ${quiz.bestPct}%${quiz.subject ? ` (${quiz.subject})` : ""} — pass mark ${SKILLS_CHECK_PASS_PCT}%`,
      honestNote: "A short in-app quiz on skills you listed. Not a third-party certification or a career-ops A–F evaluation.",
    },
  ];

  const score = checks.filter((c) => c.passed).length;
  const requiredOk = VETTING_REQUIRED_IDS.every((id) => checks.find((c) => c.id === id)?.passed);
  const vetted = requiredOk && score >= VETTING_PASS_COUNT;

  return {
    vetted,
    score,
    max: checks.length,
    checks,
    methodology:
      "Vetted means the two required checks pass and at least 3 of 4 checks pass. " +
      "Required: complete profile + self-attested work history. Optional: LinkedIn URL format, in-app skills quiz ≥ 70%. " +
      "Nothing here is independently verified with an employer or LinkedIn.",
  };
}
