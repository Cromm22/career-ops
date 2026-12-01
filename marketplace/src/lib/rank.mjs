/**
 * Rank open roles for a seeker.
 *
 * The number shown is skill-overlap from jd-skill-gap.mjs (never a guessed
 * match %). Preferences filter or reorder when the role actually has that
 * data — missing role fields are skipped, not invented.
 */

import { matchCandidateToRole } from "./match.mjs";
import { COMPANY_SIZES, LEVELS, levelLabel, sizeLabel } from "./onboarding.mjs";

/**
 * @param {object} role
 * @returns {string | null} onboarding level id, or null when the title does not say
 */
export function inferRoleLevel(role) {
  const explicit = String(role?.level || "").trim();
  if (LEVELS.some((l) => l.id === explicit)) return explicit;
  const t = String(role?.title || "").toLowerCase();
  if (!t) return null;
  if (/\b(vp|vice[-\s]?president)\b/.test(t)) return "vp";
  if (/\bdirector\b/.test(t)) return "director";
  if (/\bsenior\s+manager\b/.test(t)) return "senior-manager";
  if (/\b(staff|principal)\b/.test(t)) return "staff-principal";
  if (/\bmanager\b/.test(t)) return "manager";
  if (/\bsenior\b/.test(t)) return "senior";
  return null;
}

/**
 * @param {string} roleSize
 * @returns {string | null}
 */
export function normalizeRoleSize(roleSize) {
  const raw = String(roleSize || "").trim();
  if (COMPANY_SIZES.some((s) => s.id === raw)) return raw;
  return null;
}

/**
 * @param {string[]} tags
 * @param {string[]} haystacks
 * @returns {string | null} the first matching tag
 */
export function firstTagHit(tags, haystacks) {
  const needles = (Array.isArray(tags) ? tags : [])
    .map((t) => String(t).trim().toLowerCase())
    .filter((t) => t.length >= 2);
  const piles = (Array.isArray(haystacks) ? haystacks : [])
    .map((h) => String(h || "").trim().toLowerCase())
    .filter(Boolean);
  if (needles.length === 0 || piles.length === 0) return null;
  for (const tag of needles) {
    for (const pile of piles) {
      if (pile.includes(tag) || tag.includes(pile)) return tag;
    }
  }
  return null;
}

function workModeOf(role) {
  const raw = String(role?.workMode || "").toLowerCase().replace(/\s+/g, "");
  if (raw.includes("remote")) return "remote";
  if (raw.includes("hybrid")) return "hybrid";
  if (raw.includes("on-site") || raw.includes("onsite") || raw.includes("on_site")) return "onsite";
  const loc = String(role?.location || "").toLowerCase();
  if (/\bremote\b/.test(loc) && !/\bon-?site\b/.test(loc)) return "remote";
  return null;
}

function locationOverlap(profile, role) {
  const locations = Array.isArray(profile?.workLocations) ? profile.workLocations : [];
  const roleLoc = String(role?.location || "");
  if (!roleLoc.trim() || locations.length === 0) return null;
  const hit = firstTagHit(locations, [roleLoc]);
  return Boolean(hit);
}

/**
 * @typedef {object} RankedRole
 * @property {import('./marketplace-types').Role} role
 * @property {import('./marketplace-types').MatchResult} match
 * @property {number} score
 * @property {number} rank
 * @property {string[]} reasons
 * @property {boolean} filtered
 * @property {string | null} filterReason
 */

/**
 * @param {import('./marketplace-types').Profile} profile
 * @param {import('./marketplace-types').Role} role
 * @returns {RankedRole}
 */
export function scoreRoleForSeeker(profile, role) {
  const match = matchCandidateToRole(profile, role);
  const reasons = [...(match.reasons || [])].slice(0, 6);
  let rank = match.score;
  let filtered = false;
  let filterReason = null;

  const avoidHit = firstTagHit(profile?.avoid, [role?.company, role?.industry, role?.title]);
  if (avoidHit && firstTagHit(profile?.avoid, [role?.company, role?.industry])) {
    filtered = true;
    filterReason = `On your avoid list: ${avoidHit}`;
  } else if (avoidHit) {
    rank -= 1;
    reasons.push(`Title mentions an avoid tag (“${avoidHit}”); ranked lower.`);
  }

  const floor = Number(profile?.compFloorUsd);
  const advertised = Number(role?.compensationUsd);
  if (!filtered && Number.isFinite(floor) && floor > 0 && Number.isFinite(advertised) && advertised > 0) {
    if (advertised < floor) {
      filtered = true;
      filterReason = `Advertised comp (${advertised} USD) is below your ${floor} USD floor`;
    }
  }

  const wantLevels = Array.isArray(profile?.levels) ? profile.levels.filter(Boolean) : [];
  const roleLevel = inferRoleLevel(role);
  if (!filtered && wantLevels.length > 0 && roleLevel) {
    if (wantLevels.includes(roleLevel)) {
      rank += 0.25;
      reasons.push(`Level matches your target: ${levelLabel(roleLevel)}`);
    } else {
      rank -= 0.8;
      reasons.push(`Level is ${levelLabel(roleLevel)}; you asked for ${wantLevels.map(levelLabel).join(", ")}.`);
    }
  }

  const wantModes = Array.isArray(profile?.workModes) ? profile.workModes.filter(Boolean) : [];
  const mode = workModeOf(role);
  if (!filtered && wantModes.length > 0 && mode) {
    if (wantModes.includes(mode)) {
      rank += 0.15;
      reasons.push(`Work mode matches: ${mode}`);
    } else {
      rank -= 0.6;
      reasons.push(`Work mode is ${mode}; you selected ${wantModes.join(", ")}.`);
    }
  }

  const locHit = locationOverlap(profile, role);
  if (!filtered && locHit === true) {
    rank += 0.15;
    reasons.push(`Location overlap: ${role.location}`);
  } else if (!filtered && locHit === false && mode !== "remote") {
    rank -= 0.4;
    reasons.push(`Location “${role.location}” does not overlap your list.`);
  }

  const wantSizes = Array.isArray(profile?.companySizes) ? profile.companySizes.filter(Boolean) : [];
  const size = normalizeRoleSize(role?.companySize);
  if (!filtered && wantSizes.length > 0 && size) {
    if (wantSizes.includes(size)) {
      rank += 0.2;
      reasons.push(`Company size matches: ${sizeLabel(size)}`);
    } else {
      rank -= 0.5;
      reasons.push(`Company size is ${sizeLabel(size)}; you preferred ${wantSizes.map(sizeLabel).join(", ")}.`);
    }
  }

  const boost = firstTagHit(profile?.prioritize, [role?.company, role?.industry]);
  if (!filtered && boost) {
    rank += 0.4;
    reasons.push(`Prioritized: ${boost}`);
  }

  rank = Math.round(Math.min(5, Math.max(1, rank)) * 10) / 10;

  return {
    role,
    match,
    score: match.score,
    rank,
    reasons,
    filtered,
    filterReason,
  };
}

/**
 * @param {import('./marketplace-types').Profile} profile
 * @param {import('./marketplace-types').Role[]} roles
 * @returns {RankedRole[]}
 */
export function rankRolesForSeeker(profile, roles) {
  const rows = (Array.isArray(roles) ? roles : []).map((role) => scoreRoleForSeeker(profile, role));
  return rows
    .filter((row) => !row.filtered)
    .sort((a, b) => {
      if (b.rank !== a.rank) return b.rank - a.rank;
      return b.score - a.score;
    });
}
