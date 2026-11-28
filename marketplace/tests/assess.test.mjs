import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeAnswers, pickQuestions, publicQuestion, QUESTION_BANK } from "../src/lib/assess.mjs";

test("public questions never include the answer index", () => {
  for (const q of QUESTION_BANK) {
    const pub = publicQuestion(q);
    assert.equal("answer" in pub, false);
    assert.ok(Array.isArray(pub.choices));
  }
});

test("a Python-listed profile is served Python-tagged questions first", () => {
  const picked = pickQuestions(["Python", "PyTorch"], 5);
  assert.equal(picked.length, 5);
  assert.ok(picked.some((q) => q.skills.includes("Python")));
});

test("grading is a percentage of answered quiz items", () => {
  const picked = pickQuestions(["Python"], 5);
  const perfect = Object.fromEntries(picked.map((q) => [q.id, q.answer]));
  const result = gradeAnswers(perfect, picked.map((q) => q.id));
  assert.equal(result.scorePct, 100);
  assert.equal(result.passed, true);
  const none = gradeAnswers({}, picked.map((q) => q.id));
  assert.equal(none.scorePct, 0);
  assert.equal(none.passed, false);
});
