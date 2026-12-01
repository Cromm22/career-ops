import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { matchCandidateToRole, titleOverlap } from "../src/lib/match.mjs";
import { profileToCvMarkdown, roleToJdText } from "../src/lib/profile-cv.mjs";

const here = dirname(fileURLToPath(import.meta.url));

test("match.mjs imports career-ops jd-skill-gap rather than reimplementing it", () => {
  const src = readFileSync(join(here, "../src/lib/match.mjs"), "utf8");
  assert.match(src, /from ["']\.\.\/\.\.\/\.\.\/jd-skill-gap\.mjs["']/);
  assert.match(src, /extractJdSkills/);
  assert.match(src, /classifySkillGaps/);
});

test("an ML profile scores higher on an ML role than on a design role", () => {
  const profile = {
    fullName: "Jordan Hale",
    headline: "ML platform engineer",
    location: "Austin, TX",
    summary: "Production ML platforms, fraud detection, model registry.",
    skills: ["Python", "PyTorch", "Kubernetes", "AWS", "SQL"],
    targetRoles: ["Senior ML Engineer", "ML Platform Lead"],
    experience: [
      {
        employer: "TechFin Corp (example)",
        title: "Senior ML Engineer",
        start: "2020",
        bullets: ["Shipped PyTorch models on Kubernetes and AWS"],
      },
    ],
  };
  const mlRole = {
    title: "Senior ML Platform Engineer",
    company: "Northwind Labs (example)",
    location: "Austin, TX",
    summary: "Own the internal ML platform.",
    requirements: ["Python", "PyTorch", "Kubernetes", "AWS", "SQL"],
  };
  const designRole = {
    title: "Product Designer",
    company: "Harbor Health (example)",
    location: "Chicago, IL",
    summary: "Clinician workflow design.",
    requirements: ["Figma", "Product Design", "Accessibility", "User Research"],
  };
  const ml = matchCandidateToRole(profile, mlRole);
  const design = matchCandidateToRole(profile, designRole);
  assert.ok(ml.score > design.score, `expected ML ${ml.score} > design ${design.score}`);
  assert.ok(ml.gaps.existing.length >= 3, `existing skills: ${ml.gaps.existing.join(",")}`);
  assert.match(ml.methodology, /Skill-overlap/);
  assert.match(ml.methodology, /Not a guessed match percentage/);
});

test("profile markdown keeps a Skills heading so classifySkillGaps can split named skills", () => {
  const md = profileToCvMarkdown({
    fullName: "Sam Rivera",
    skills: ["Figma", "Accessibility"],
    summary: "Designer",
  });
  assert.match(md, /^## Skills$/m);
  const jd = roleToJdText({
    title: "Product Designer",
    requirements: ["Figma", "Accessibility"],
  });
  assert.match(jd, /^## Requirements$/m);
});

test("titleOverlap is conservative on stopwords", () => {
  assert.ok(titleOverlap("Senior ML Engineer", "ML Engineer") > 0.4);
  assert.equal(titleOverlap("the and for", "the and for"), 0);
});
