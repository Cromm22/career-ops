import { test } from "node:test";
import assert from "node:assert/strict";
import { inferRoleLevel, rankRolesForSeeker, scoreRoleForSeeker } from "../src/lib/rank.mjs";

const cv = `# Jordan Hale

## Experience

- Shipped PyTorch models on Kubernetes and AWS
- Kafka fraud pipeline in Python

## Skills

- Python, PyTorch, Kubernetes, AWS, SQL
`;

const profile = {
  fullName: "Jordan Hale",
  cvText: cv,
  workLocations: ["Austin, TX"],
  workModes: ["hybrid", "remote"],
  levels: ["senior", "staff-principal"],
  prioritize: ["applied AI"],
  avoid: ["tobacco"],
  companySizes: ["startup-lt-50"],
  compFloorUsd: 150000,
};

const mlRole = {
  id: "ml",
  title: "Senior ML Platform Engineer",
  company: "Northwind Labs (example)",
  location: "Austin, TX or remote (US)",
  workMode: "hybrid",
  level: "senior",
  companySize: "startup-lt-50",
  industry: "applied AI",
  summary: "Own the internal ML platform.",
  requirements: ["Python", "PyTorch", "Kubernetes", "AWS", "SQL"],
};

const designRole = {
  id: "design",
  title: "Product Designer",
  company: "Harbor Health (example)",
  location: "Chicago, IL",
  workMode: "hybrid",
  industry: "health",
  summary: "Clinician workflow design.",
  requirements: ["Figma", "Product Design", "Accessibility", "User Research"],
};

test("inferRoleLevel reads Senior / Staff from the title when level is omitted", () => {
  assert.equal(inferRoleLevel({ title: "Senior ML Platform Engineer" }), "senior");
  assert.equal(inferRoleLevel({ title: "Staff Backend Engineer" }), "staff-principal");
  assert.equal(inferRoleLevel({ title: "Product Designer" }), null);
});

test("avoid-list company/industry matches are filtered, not scored as a fake match", () => {
  const avoided = scoreRoleForSeeker(
    { ...profile, avoid: ["Harbor Health"] },
    designRole,
  );
  assert.equal(avoided.filtered, true);
  assert.match(avoided.filterReason, /avoid/i);
});

test("comp floor filters only when the role actually lists compensation", () => {
  const noComp = scoreRoleForSeeker(profile, mlRole);
  assert.equal(noComp.filtered, false);
  const low = scoreRoleForSeeker(profile, { ...mlRole, compensationUsd: 90000 });
  assert.equal(low.filtered, true);
  const high = scoreRoleForSeeker(profile, { ...mlRole, compensationUsd: 200000 });
  assert.equal(high.filtered, false);
});

test("ranked results keep the classifier overlap as the displayed score", () => {
  const ranked = rankRolesForSeeker(profile, [mlRole, designRole]);
  const ml = ranked.find((r) => r.role.id === "ml");
  const design = ranked.find((r) => r.role.id === "design");
  assert.ok(ml.score > design.score);
  assert.equal(ml.score, ml.match.score);
  assert.ok(ml.match.gaps.existing.length >= 3);
  assert.match(ml.match.methodology, /Skill-overlap/);
  assert.match(ml.reasons.join(" "), /Prioritized/i);
});
