import { test } from "node:test";
import assert from "node:assert/strict";
import { completeness, evaluateVetting, looksLikeLinkedInProfile } from "../src/lib/vetting.mjs";

const solidProfile = {
  fullName: "Jordan Hale",
  headline: "ML platform engineer — fraud and ranking",
  location: "Austin, TX",
  summary: "x".repeat(80),
  skills: ["Python", "PyTorch", "Kubernetes"],
  linkedin: "https://linkedin.com/in/example-jordan-hale",
  experience: [
    {
      employer: "TechFin Corp (example)",
      title: "Senior ML Engineer",
      start: "2020",
      bullets: ["Built a real-time fraud pipeline"],
    },
  ],
};

test("a complete profile with history, LinkedIn URL, and a passing quiz is vetted", () => {
  const result = evaluateVetting(solidProfile, [{ scorePct: 80, passed: true, subject: "listed-skills" }]);
  assert.equal(result.vetted, true);
  assert.equal(result.score, 4);
  assert.ok(result.methodology.includes("not independently verified") || result.methodology.includes("Nothing here is independently verified"));
});

test("missing work history cannot be vetted even with a quiz", () => {
  const result = evaluateVetting({ ...solidProfile, experience: [] }, [{ scorePct: 100, passed: true }]);
  assert.equal(result.vetted, false);
  assert.equal(result.checks.find((c) => c.id === "work-history").passed, false);
});

test("LinkedIn check is a URL format check, not verification", () => {
  assert.equal(looksLikeLinkedInProfile("https://linkedin.com/in/example-jordan-hale"), true);
  assert.equal(looksLikeLinkedInProfile("https://example.com/jordan"), false);
  const result = evaluateVetting(solidProfile, []);
  const linkedin = result.checks.find((c) => c.id === "linkedin-url");
  assert.match(linkedin.honestNote, /do not log into LinkedIn/i);
});

test("completeness requires a real summary, not a stub", () => {
  const short = completeness({ ...solidProfile, summary: "Hi" });
  assert.equal(short.summary, false);
  assert.equal(completeness(solidProfile).filled, 6);
});
