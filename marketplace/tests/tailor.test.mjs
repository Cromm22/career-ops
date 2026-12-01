import { test } from "node:test";
import assert from "node:assert/strict";
import { llmConfigured, reorderByRelevance, tailorResumeDeterministic } from "../src/lib/tailor.mjs";

const cv = `# Jordan Hale

## Experience

### TechFin Corp (example)

- Set up experiment tracking in MLflow
- Designed a real-time fraud pipeline (Kafka → features → inference)
- Led a 3-engineer ML platform: model registry, feature store, deployment CI

## Skills

- Python, PyTorch, Kubernetes, AWS, SQL, MLflow
`;

test("deterministic tailor does not invent employers or skills", () => {
  const profile = { cvText: cv };
  const role = {
    title: "Senior ML Platform Engineer",
    company: "Northwind Labs (example)",
    requirements: ["Python", "PyTorch", "Kubernetes", "AWS", "SQL", "Figma"],
  };
  const { markdown, method } = tailorResumeDeterministic(profile, role);
  assert.equal(method, "deterministic");
  assert.match(markdown, /TechFin Corp \(example\)/);
  assert.match(markdown, /Matched skills/);
  assert.match(markdown, /Python/);
  assert.match(markdown, /Not found in your CV/);
  assert.match(markdown, /Figma/);
  assert.equal(/Acme Corp/.test(markdown), false);
  assert.equal(markdown.includes("invent"), false);
});

test("reorderByRelevance moves overlapping bullets above unrelated ones", () => {
  const reordered = reorderByRelevance(cv, ["Kafka", "Kubernetes"]);
  const kafka = reordered.indexOf("Kafka");
  const mlflow = reordered.indexOf("MLflow");
  assert.ok(kafka >= 0 && mlflow >= 0);
  assert.ok(kafka < mlflow, "Kafka bullet should sort above the MLflow bullet");
});

test("llmConfigured is false without keys", () => {
  const prev = {
    VETTD_LLM_KEY: process.env.VETTD_LLM_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  };
  delete process.env.VETTD_LLM_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  try {
    assert.equal(llmConfigured(), false);
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
