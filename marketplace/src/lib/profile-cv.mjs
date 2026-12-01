/**
 * Render a marketplace profile as career-ops cv.md-shaped markdown so
 * jd-skill-gap.mjs can classify skills the same way the CLI does.
 *
 * This is a view of the profile, not a second CV store.
 */

/**
 * @param {object} profile
 * @returns {string}
 */
export function profileToCvMarkdown(profile) {
  const p = profile && typeof profile === "object" ? profile : {};
  const lines = [];
  const name = String(p.fullName || "Candidate").trim() || "Candidate";
  lines.push(`# ${name}`, "");
  if (p.location) lines.push(`**Location:** ${p.location}`);
  if (p.email) lines.push(`**Email:** ${p.email}`);
  if (p.linkedin) lines.push(`**LinkedIn:** ${p.linkedin}`);
  if (p.github) lines.push(`**GitHub:** ${p.github}`);
  if (p.headline) lines.push("", p.headline);
  lines.push("");

  if (p.summary) {
    lines.push("## Professional Summary", "", String(p.summary).trim(), "");
  }

  const experience = Array.isArray(p.experience) ? p.experience : [];
  if (experience.length > 0) {
    lines.push("## Experience", "");
    for (const job of experience) {
      const employer = String(job.employer || "Employer").trim();
      const loc = job.location ? ` — ${job.location}` : "";
      lines.push(`### ${employer}${loc}`, "");
      if (job.title) lines.push(`**${job.title}**`);
      const dates = [job.start, job.end || "present"].filter(Boolean).join("–");
      if (dates) lines.push(dates, "");
      const bullets = Array.isArray(job.bullets) ? job.bullets : [];
      for (const bullet of bullets) {
        const text = String(bullet || "").trim();
        if (text) lines.push(`- ${text}`);
      }
      lines.push("");
    }
  }

  const skills = Array.isArray(p.skills) ? p.skills.filter(Boolean) : [];
  if (skills.length > 0) {
    lines.push("## Skills", "", `- ${skills.join(", ")}`, "");
  }

  const targets = Array.isArray(p.targetRoles) ? p.targetRoles.filter(Boolean) : [];
  if (targets.length > 0) {
    lines.push("## Target roles", "", targets.map((t) => `- ${t}`).join("\n"), "");
  }

  return lines.join("\n").trim() + "\n";
}

/**
 * @param {object} role
 * @returns {string}
 */
export function roleToJdText(role) {
  const r = role && typeof role === "object" ? role : {};
  const lines = [];
  lines.push(`# ${r.title || "Role"}`, "");
  if (r.company) lines.push(`**Company:** ${r.company}`);
  if (r.location) lines.push(`**Location:** ${r.location}`);
  lines.push("");
  if (r.summary) {
    lines.push("## About the role", "", String(r.summary).trim(), "");
  }
  const requirements = Array.isArray(r.requirements) ? r.requirements.filter(Boolean) : [];
  lines.push("## Requirements", "");
  if (requirements.length > 0) {
    for (const req of requirements) lines.push(`- ${req}`);
  } else {
    lines.push("- (none listed)");
  }
  lines.push("");
  if (r.description) {
    lines.push("## Description", "", String(r.description).trim(), "");
  }
  return lines.join("\n").trim() + "\n";
}
