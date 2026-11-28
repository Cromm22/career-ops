"use server";

import { redirect } from "next/navigation";
import { gradeAnswers, pickQuestions } from "@/lib/assess.mjs";
import { clearSessionCookie, requireUser, writeSessionCookie } from "@/lib/auth-server";
import {
  authenticate,
  createRole,
  expressInterest,
  findProfile,
  loadStore,
  recordAssessment,
  registerUser,
  upsertProfile,
} from "@/lib/store.mjs";

function str(form: FormData, key: string) {
  return String(form.get(key) || "").trim();
}

export async function loginAction(formData: FormData) {
  const email = str(formData, "email");
  const password = String(formData.get("password") || "");
  const next = str(formData, "next");
  const store = await loadStore();
  const user = authenticate(store, email, password);
  if (!user) {
    const dest = next ? `/login?error=1&next=${encodeURIComponent(next)}` : "/login?error=1";
    redirect(dest);
  }
  await writeSessionCookie(user);
  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  redirect(user.role === "hiring" ? "/hire" : "/seeker");
}

export async function signupAction(formData: FormData) {
  const result = await registerUser({
    email: str(formData, "email"),
    password: String(formData.get("password") || ""),
    role: str(formData, "role") as "seeker" | "hiring",
    fullName: str(formData, "fullName"),
  }) as { ok: boolean; error?: string; user?: { id: string; email: string; role: "seeker" | "hiring" } };
  if (!result.ok || !result.user) {
    redirect(`/signup?error=${encodeURIComponent(result.error || "Could not create account")}`);
  }
  await writeSessionCookie(result.user);
  redirect(result.user.role === "hiring" ? "/hire/roles/new" : "/seeker/profile");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/");
}

function listField(value: string) {
  return value
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function saveProfileAction(formData: FormData) {
  const user = await requireUser("seeker");
  const experience = [0, 1, 2].map((i) => ({
    employer: str(formData, `exp-${i}-employer`),
    title: str(formData, `exp-${i}-title`),
    location: str(formData, `exp-${i}-location`),
    start: str(formData, `exp-${i}-start`),
    end: str(formData, `exp-${i}-end`),
    bullets: listField(str(formData, `exp-${i}-bullets`)),
  })).filter((j) => j.employer || j.title);

  await upsertProfile(user.id, {
    fullName: str(formData, "fullName"),
    headline: str(formData, "headline"),
    location: str(formData, "location"),
    summary: str(formData, "summary"),
    linkedin: str(formData, "linkedin"),
    github: str(formData, "github"),
    skills: listField(str(formData, "skills")),
    targetRoles: listField(str(formData, "targetRoles")),
    experience,
    email: user.email,
    example: false,
  });
  redirect("/seeker/profile?saved=1");
}

export async function applyAction(formData: FormData) {
  const user = await requireUser("seeker");
  const roleId = str(formData, "roleId");
  const note = str(formData, "note");
  const result = await expressInterest({ seekerUserId: user.id, roleId, note });
  if (!result.ok) {
    redirect(`/seeker/jobs/${roleId}?error=${encodeURIComponent(result.error || "Could not apply")}`);
  }
  redirect(`/seeker/jobs/${roleId}?applied=1`);
}

export async function createRoleAction(formData: FormData) {
  const user = await requireUser("hiring");
  const title = str(formData, "title");
  const company = str(formData, "company");
  if (!title || !company) {
    redirect("/hire/roles/new?error=Title%20and%20company%20are%20required");
  }
  const role = await createRole(user.id, {
    title,
    company,
    location: str(formData, "location"),
    workMode: str(formData, "workMode"),
    summary: str(formData, "summary"),
    description: str(formData, "description"),
    requirementsText: str(formData, "requirements"),
  });
  redirect(`/hire/roles/${(role as { id: string }).id}`);
}

export async function submitAssessmentAction(formData: FormData) {
  const user = await requireUser("seeker");
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  const ids = str(formData, "questionIds").split(",").filter(Boolean);
  const answers: Record<string, number> = {};
  for (const id of ids) {
    const raw = formData.get(`q-${id}`);
    if (raw != null && String(raw) !== "") answers[id] = Number(raw);
  }
  const result = gradeAnswers(answers, ids);
  const subject = pickQuestions(profile?.skills || []).map((q) => q.skills[0]).join(", ");
  await recordAssessment(user.id, result, subject || "listed-skills");
  redirect(`/seeker/assess?done=1&pct=${result.scorePct}&passed=${result.passed ? "1" : "0"}`);
}
