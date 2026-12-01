/**
 * Tailor a resume to a role using only the uploaded CV text.
 * Default path is deterministic (reorder bullets and skills by JD overlap).
 * Optional LLM path rephrases but is instructed not to invent experience.
 */

import { matchCandidateToRole } from "./match.mjs";
import { roleToJdText } from "./profile-cv.mjs";

/**
 * @returns {boolean}
 */
export function llmConfigured() {
  return Boolean(
    process.env.VETTD_LLM_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.ANTHROPIC_API_KEY?.trim(),
  );
}

function skillTokens(skills) {
  return (Array.isArray(skills) ? skills : [])
    .map((s) => String(s).toLowerCase())
    .filter(Boolean);
}

function bulletScore(line, tokens) {
  const lower = line.toLowerCase();
  let n = 0;
  for (const t of tokens) {
    if (t.length >= 2 && lower.includes(t)) n += 1;
  }
  return n;
}

/**
 * Reorder bullet lines within each heading block by overlap with matched skills.
 * Headings and non-bullet prose stay in place. No new lines are invented.
 * @param {string} cvText
 * @param {string[]} matchedSkills
 * @returns {string}
 */
export function reorderByRelevance(cvText, matchedSkills) {
  const tokens = skillTokens(matchedSkills);
  const lines = String(cvText || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const isBullet = /^\s*[-*•]\s+/.test(line);
    if (!isBullet) {
      out.push(line);
      i += 1;
      continue;
    }
    const group = [];
    while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
      group.push(lines[i]);
      i += 1;
    }
    group.sort((a, b) => bulletScore(b, tokens) - bulletScore(a, tokens));
    out.push(...group);
  }
  return out.join("\n").trim() + "\n";
}

function highlightHeader(role, match, method) {
  const matched = [...(match.gaps?.existing || []), ...(match.gaps?.supportedByResume || [])];
  const gap = match.gaps?.gap || [];
  const lines = [
    `<!-- Tailored for ${role.title || "role"} at ${role.company || "company"}.`,
    `     Method: ${method}. Only content from the uploaded CV was used. -->`,
    "",
    "## Matched skills for this role",
    "",
  ];
  if (matched.length === 0) {
    lines.push("- None of the posting’s named skills appear in your CV.");
  } else {
    for (const s of matched) lines.push(`- ${s}`);
  }
  lines.push("");
  if (gap.length > 0) {
    lines.push("## Not found in your CV (not added)");
    lines.push("");
    for (const s of gap) lines.push(`- ${s}`);
    lines.push("");
  }
  return lines.join("\n");
}

/**
 * @param {object} profile
 * @param {object} role
 * @returns {{markdown: string, method: 'deterministic', match: object}}
 */
export function tailorResumeDeterministic(profile, role) {
  const match = matchCandidateToRole(profile, role);
  const matched = [...match.gaps.existing, ...match.gaps.supportedByResume];
  const body = reorderByRelevance(String(profile?.cvText || "").trim(), matched);
  const markdown = `${highlightHeader(role, match, "deterministic reorder")}${body}`;
  return { markdown, method: "deterministic", match };
}

function stripFence(text) {
  return String(text || "")
    .replace(/^```(?:markdown|md)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
}

async function callOpenAi(prompt) {
  const key = process.env.VETTD_LLM_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
  const base = (process.env.VETTD_LLM_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.VETTD_LLM_MODEL || "gpt-4o-mini";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            "You tailor resumes. Use only facts in the source CV. You may reorder, rephrase, and emphasize. Never invent employers, titles, dates, metrics, skills, tools, or projects. If a job-posting skill is not in the CV, do not add it. Output markdown only.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const json = await res.json();
  return stripFence(json?.choices?.[0]?.message?.content);
}

async function callAnthropic(prompt) {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  const model = process.env.VETTD_LLM_MODEL || "claude-sonnet-4-5-20250929";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 4000,
      temperature: 0.2,
      system:
        "You tailor resumes. Use only facts in the source CV. You may reorder, rephrase, and emphasize. Never invent employers, titles, dates, metrics, skills, tools, or projects. If a job-posting skill is not in the CV, do not add it. Output markdown only.",
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const json = await res.json();
  const text = (json?.content || []).map((b) => b.text).filter(Boolean).join("\n");
  return stripFence(text);
}

/**
 * @param {object} profile
 * @param {object} role
 * @returns {Promise<{markdown: string, method: 'llm' | 'deterministic', match: object, fallbackNote?: string}>}
 */
export async function tailorResume(profile, role) {
  const det = tailorResumeDeterministic(profile, role);
  if (!llmConfigured()) {
    return det;
  }
  const match = det.match;
  const prompt = [
    `Job: ${role.title} at ${role.company}`,
    "",
    "Job description:",
    roleToJdText(role),
    "",
    "Skills already present in the CV (you may highlight these):",
    [...match.gaps.existing, ...match.gaps.supportedByResume].join(", ") || "(none)",
    "",
    "Skills in the posting that are NOT in the CV (do not add them):",
    match.gaps.gap.join(", ") || "(none)",
    "",
    "SOURCE CV (do not add facts that are not here):",
    String(profile?.cvText || ""),
  ].join("\n");

  try {
    const useAnthropic = Boolean(process.env.ANTHROPIC_API_KEY?.trim())
      && !process.env.VETTD_LLM_KEY?.trim()
      && !process.env.OPENAI_API_KEY?.trim();
    const text = useAnthropic ? await callAnthropic(prompt) : await callOpenAi(prompt);
    if (!text || text.length < 40) throw new Error("empty LLM output");
    const markdown = `${highlightHeader(role, match, "LLM rephrase of uploaded CV")}${text}\n`;
    return { markdown, method: "llm", match };
  } catch (err) {
    return {
      ...det,
      fallbackNote: `LLM tailoring failed (${err instanceof Error ? err.message : "error"}); used deterministic reorder instead.`,
    };
  }
}
