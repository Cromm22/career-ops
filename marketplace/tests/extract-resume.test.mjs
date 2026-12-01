import { test } from "node:test";
import assert from "node:assert/strict";
import { ensureSkillsHeading, extractResumeBytes, resumeKind } from "../src/lib/extract-resume.mjs";

test("resumeKind maps common extensions", () => {
  assert.equal(resumeKind("cv.pdf", "application/pdf"), "pdf");
  assert.equal(resumeKind("cv.docx", ""), "docx");
  assert.equal(resumeKind("cv.txt", "text/plain"), "txt");
  assert.equal(resumeKind("cv.exe", ""), null);
});

test("TXT extraction keeps the uploaded words and adds a Skills heading from named skills", async () => {
  const body = [
    "# Ada Example",
    "",
    "Built production services in Python and Kubernetes on AWS.",
    "Also used SQL every week.",
  ].join("\n");
  const { text, kind } = await extractResumeBytes(Buffer.from(body, "utf8"), { name: "ada.txt", type: "text/plain" });
  assert.equal(kind, "txt");
  assert.match(text, /Python and Kubernetes/);
  assert.match(text, /^## Skills$/m);
  assert.match(text, /Python/);
});

test("ensureSkillsHeading does not invent skills that are not in the text", () => {
  const out = ensureSkillsHeading("I like long walks on the beach.");
  assert.equal(out.includes("## Skills"), false);
});

test("empty or tiny files are refused", async () => {
  await assert.rejects(
    () => extractResumeBytes(Buffer.from("hi"), { name: "x.txt" }),
    /enough text/i,
  );
});
