"use server";

import { redirect } from "next/navigation";
import { clearSessionCookie, requireUser, writeSessionCookie } from "@/lib/auth-server";
import { extractResumeFile } from "@/lib/extract-resume.mjs";
import {
  COMPANY_SIZES,
  LEVELS,
  WORK_MODES,
  looksLikeLinkedInProfile,
  parseTags,
} from "@/lib/onboarding.mjs";
import { nowIso } from "@/lib/ids.mjs";
import {
  authenticate,
  findProfile,
  listOpenRoles,
  loadStore,
  registerUser,
  saveTailoredDrafts,
  upsertProfile,
} from "@/lib/store.mjs";
import { tailorResume } from "@/lib/tailor.mjs";

function str(form: FormData, key: string) {
  return String(form.get(key) || "").trim();
}

function picked(form: FormData, key: string, allowed: string[]) {
  const allow = new Set(allowed);
  return form.getAll(key).map((v) => String(v)).filter((v) => allow.has(v));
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
  redirect("/seeker");
}

export async function signupAction(formData: FormData) {
  const result = await registerUser({
    email: str(formData, "email"),
    password: String(formData.get("password") || ""),
    fullName: str(formData, "fullName"),
  }) as { ok: boolean; error?: string; user?: { id: string; email: string; role: "seeker" } };
  if (!result.ok || !result.user) {
    redirect(`/signup?error=${encodeURIComponent(result.error || "Could not create account")}`);
  }
  await writeSessionCookie(result.user);
  redirect("/seeker/onboard?step=1");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/");
}

function onboardError(step: number, message: string): never {
  redirect(`/seeker/onboard?step=${step}&error=${encodeURIComponent(message)}`);
}

export async function saveResumeAction(formData: FormData) {
  const user = await requireUser();
  const store = await loadStore();
  const current = findProfile(store, user.id);
  const file = formData.get("resume");
  const hasFile = file instanceof File && file.size > 0;
  if (!hasFile) {
    if (String(current?.cvText || "").trim()) {
      await upsertProfile(user.id, { onboardingStep: 2, onboardingComplete: false });
      redirect("/seeker/onboard?step=2");
    }
    onboardError(1, "Upload a PDF, DOCX, or TXT resume.");
  }
  try {
    const extracted = await extractResumeFile(file as File);
    await upsertProfile(user.id, {
      cvText: extracted.text,
      cvFileName: extracted.fileName,
      onboardingStep: 2,
      onboardingComplete: false,
    });
  } catch (err) {
    onboardError(1, err instanceof Error ? err.message : "Could not read that file.");
  }
  redirect("/seeker/onboard?step=2");
}

export async function saveLinkedInAction(formData: FormData) {
  const user = await requireUser();
  const linkedin = str(formData, "linkedin");
  if (linkedin && !looksLikeLinkedInProfile(linkedin)) {
    onboardError(2, "Use a linkedin.com/in/… URL, or leave the field blank.");
  }
  await upsertProfile(user.id, { linkedin, onboardingStep: 3, onboardingComplete: false });
  redirect("/seeker/onboard?step=3");
}

export async function saveLocationsAction(formData: FormData) {
  const user = await requireUser();
  const workLocations = parseTags(str(formData, "locations"));
  const workModes = picked(formData, "workMode", WORK_MODES.map((m) => m.id));
  await upsertProfile(user.id, { workLocations, workModes, onboardingStep: 4, onboardingComplete: false });
  redirect("/seeker/onboard?step=4");
}

export async function saveCompAction(formData: FormData) {
  const user = await requireUser();
  const raw = str(formData, "compFloorUsd").replace(/[$,\s]/g, "");
  if (!raw) {
    await upsertProfile(user.id, { compFloorUsd: null, onboardingStep: 5, onboardingComplete: false });
    redirect("/seeker/onboard?step=5");
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) {
    onboardError(4, "Enter a number in USD, or leave it blank.");
  }
  await upsertProfile(user.id, { compFloorUsd: Math.round(n), onboardingStep: 5, onboardingComplete: false });
  redirect("/seeker/onboard?step=5");
}

export async function saveLevelsAction(formData: FormData) {
  const user = await requireUser();
  const levels = picked(formData, "level", LEVELS.map((l) => l.id));
  await upsertProfile(user.id, { levels, onboardingStep: 6, onboardingComplete: false });
  redirect("/seeker/onboard?step=6");
}

export async function savePrioritizeAction(formData: FormData) {
  const user = await requireUser();
  await upsertProfile(user.id, {
    prioritize: parseTags(str(formData, "prioritize")),
    onboardingStep: 7,
    onboardingComplete: false,
  });
  redirect("/seeker/onboard?step=7");
}

export async function saveAvoidAction(formData: FormData) {
  const user = await requireUser();
  await upsertProfile(user.id, {
    avoid: parseTags(str(formData, "avoid")),
    onboardingStep: 8,
    onboardingComplete: false,
  });
  redirect("/seeker/onboard?step=8");
}

export async function saveSizesAction(formData: FormData) {
  const user = await requireUser();
  const companySizes = picked(formData, "companySize", COMPANY_SIZES.map((s) => s.id));
  await upsertProfile(user.id, {
    companySizes,
    onboardingStep: 8,
    onboardingComplete: true,
  });
  redirect("/seeker/results");
}

export async function tailorSelectedAction(formData: FormData) {
  const user = await requireUser();
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  if (!profile || !String(profile.cvText || "").trim()) {
    redirect("/seeker/onboard?step=1");
  }
  const selected = formData.getAll("roleId").map((v) => String(v)).filter(Boolean);
  if (selected.length === 0) {
    redirect("/seeker/tailor?error=" + encodeURIComponent("Pick at least one role."));
  }
  const roles = await listOpenRoles();
  const drafts: Record<string, { markdown: string; method: string; at: string; roleTitle?: string; company?: string }> = {};
  for (const roleId of selected) {
    const role = roles.find((r: { id: string }) => r.id === roleId);
    if (!role) continue;
    const result = await tailorResume(profile, role);
    drafts[role.id] = {
      markdown: result.markdown,
      method: result.method,
      at: nowIso(),
      roleTitle: role.title,
      company: role.company,
    };
  }
  if (Object.keys(drafts).length === 0) {
    redirect("/seeker/tailor?error=" + encodeURIComponent("Those roles were not found."));
  }
  await saveTailoredDrafts(user.id, drafts);
  redirect("/seeker/tailor?done=1");
}
