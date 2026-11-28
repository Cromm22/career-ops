/**
 * In-app skills quiz. Honest: this is not a certification.
 * Questions are tagged to skills the candidate listed; unmatched skills get a
 * small general set so the check can still run.
 */

export const QUESTION_BANK = Object.freeze([
  {
    id: "py-comprehension",
    skills: ["Python"],
    prompt: "In Python, what does `[x for x in items if x]` produce?",
    choices: [
      "A new list of the truthy items",
      "A generator that yields truthy items",
      "It mutates `items` in place",
      "A set of unique items",
    ],
    answer: 0,
  },
  {
    id: "py-gil",
    skills: ["Python"],
    prompt: "CPython's GIL most directly limits which of the following?",
    choices: [
      "CPU-bound threads in a single process",
      "Async IO with asyncio",
      "Multiprocessing process count",
      "JSON parsing speed",
    ],
    answer: 0,
  },
  {
    id: "ts-narrow",
    skills: ["TypeScript", "JavaScript"],
    prompt: "Given `function f(x: string | null)`, which check narrows `x` to `string`?",
    choices: [
      "if (x) { ... }",
      "if (typeof x === 'object') { ... }",
      "if (x == undefined) { ... }",
      "if (Array.isArray(x)) { ... }",
    ],
    answer: 0,
  },
  {
    id: "react-state",
    skills: ["React", "TypeScript", "JavaScript"],
    prompt: "Why does React recommend a state updater function (`setN(n => n + 1)`) when the next value depends on the previous one?",
    choices: [
      "Updates may be batched; the closure can see a stale value",
      "It is required to update objects",
      "It skips re-renders",
      "It runs on the server only",
    ],
    answer: 0,
  },
  {
    id: "k8s-probe",
    skills: ["Kubernetes", "k8s"],
    prompt: "A Kubernetes liveness probe failing typically causes what?",
    choices: [
      "The kubelet restarts the container",
      "The Service is deleted",
      "The Deployment replica count is scaled to zero",
      "etcd compaction",
    ],
    answer: 0,
  },
  {
    id: "sql-index",
    skills: ["SQL", "PostgreSQL", "Postgres"],
    prompt: "A B-tree index on `users(email)` is usually most useful for which query shape?",
    choices: [
      "WHERE email = 'a@b.com'",
      "WHERE email LIKE '%gmail.com'",
      "SELECT COUNT(*) FROM users",
      "ORDER BY created_at DESC",
    ],
    answer: 0,
  },
  {
    id: "aws-iam",
    skills: ["AWS", "Amazon Web Services"],
    prompt: "The principle of least privilege in IAM means:",
    choices: [
      "Grant only the actions a principal needs, on the resources it needs",
      "Always use the root account for automation",
      "Attach AdministratorAccess to every role so nothing 403s",
      "Disable CloudTrail to reduce cost",
    ],
    answer: 0,
  },
  {
    id: "ml-split",
    skills: ["Machine Learning", "PyTorch", "TensorFlow", "scikit-learn"],
    prompt: "A model that scores 99% on the training set and 60% on a held-out test set is most likely:",
    choices: [
      "Overfitting",
      "Underfitting",
      "Correctly calibrated",
      "Immune to distribution shift",
    ],
    answer: 0,
  },
  {
    id: "design-a11y",
    skills: ["Product Design", "UX", "Figma", "Accessibility"],
    prompt: "WCAG 2.2 AA for normal body text generally requires a contrast ratio of at least:",
    choices: ["4.5:1", "2:1", "7:1 for all text including large headings", "No ratio; color is enough"],
    answer: 0,
  },
  {
    id: "mlops-drift",
    skills: ["MLOps", "MLflow", "SageMaker"],
    prompt: "Feature drift in production most nearly means:",
    choices: [
      "The input distribution has changed relative to training",
      "The model file is a newer pickle protocol",
      "GPU utilization is high",
      "The learning rate was annealed",
    ],
    answer: 0,
  },
]);

const GENERAL_IDS = ["ts-narrow", "sql-index", "py-comprehension"];

/**
 * @param {string[] | undefined} listedSkills
 * @param {number} [count]
 * @returns {typeof QUESTION_BANK}
 */
export function pickQuestions(listedSkills, count = 5) {
  const listed = new Set((listedSkills || []).map((s) => String(s).toLowerCase()));
  const matched = QUESTION_BANK.filter((q) =>
    q.skills.some((s) => listed.has(s.toLowerCase())),
  );
  const general = QUESTION_BANK.filter((q) => GENERAL_IDS.includes(q.id));
  const seen = new Set();
  const out = [];
  for (const q of [...matched, ...general, ...QUESTION_BANK]) {
    if (seen.has(q.id)) continue;
    seen.add(q.id);
    out.push(q);
    if (out.length >= count) break;
  }
  return out;
}

/**
 * Public view of a question (no answer index).
 * @param {typeof QUESTION_BANK[number]} q
 */
export function publicQuestion(q) {
  return { id: q.id, prompt: q.prompt, choices: q.choices, skills: q.skills };
}

/**
 * @param {Record<string, number>} answers map of question id → choice index
 * @param {string[]} questionIds
 * @returns {{scorePct: number, passed: boolean, total: number, correct: number, results: Array<{id: string, correct: boolean, expected: number, got: number}>}}
 */
export function gradeAnswers(answers, questionIds) {
  const byId = new Map(QUESTION_BANK.map((q) => [q.id, q]));
  const ids = Array.isArray(questionIds) && questionIds.length > 0
    ? questionIds
    : Object.keys(answers || {});
  const results = [];
  let correct = 0;
  for (const id of ids) {
    const q = byId.get(id);
    if (!q) continue;
    const got = Number(answers?.[id]);
    const ok = Number.isInteger(got) && got === q.answer;
    if (ok) correct += 1;
    results.push({ id, correct: ok, expected: q.answer, got: Number.isInteger(got) ? got : -1 });
  }
  const total = results.length;
  const scorePct = total === 0 ? 0 : Math.round((correct / total) * 100);
  return {
    scorePct,
    passed: total > 0 && scorePct >= 70,
    total,
    correct,
    results,
  };
}
