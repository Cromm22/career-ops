/**
 * File-backed store for the marketplace MVP.
 *
 * JSON is the source of truth (career-ops doctrine: files are canonical).
 * Runtime data lives in marketplace/.data/ (gitignored). First run copies
 * seeds/demo.json and hashes demo passwords. Example records keep `example: true`.
 */

import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { hashPassword, verifyPassword } from "./passwords.mjs";
import { evaluateVetting } from "./vetting.mjs";
import { matchCandidateToRole } from "./match.mjs";
import { newId, nowIso } from "./ids.mjs";
import { dataDir, secretPath, seedPath, storePath } from "./paths.mjs";

const emptyStore = () => ({
  users: [],
  profiles: [],
  roles: [],
  applications: [],
  assessments: [],
});

function withLock(fn) {
  const dir = dataDir();
  const lockFile = join(dir, "store.lock");
  mkdirSync(dir, { recursive: true });
  let fd;
  const started = Date.now();
  for (;;) {
    try {
      fd = openSync(lockFile, "wx");
      break;
    } catch (err) {
      if (err && err.code === "EEXIST") {
        if (Date.now() - started > 5000) {
          // Stale lock from a crashed writer: take it rather than hang forever.
          try { unlinkSync(lockFile); } catch { /* ignore */ }
          continue;
        }
        const waitUntil = Date.now() + 25;
        while (Date.now() < waitUntil) { /* short lock wait */ }
        continue;
      }
      throw err;
    }
  }
  try {
    return fn();
  } finally {
    closeSync(fd);
    try { unlinkSync(lockFile); } catch { /* ignore */ }
  }
}

function atomicWrite(path, json) {
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, JSON.stringify(json, null, 2) + "\n", "utf8");
  renameSync(tmp, path);
}

function readRaw() {
  const path = storePath();
  if (!existsSync(path)) return null;
  const parsed = JSON.parse(readFileSync(path, "utf8"));
  if (!parsed || typeof parsed !== "object") throw new Error("marketplace store is not an object");
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
    roles: Array.isArray(parsed.roles) ? parsed.roles : [],
    applications: Array.isArray(parsed.applications) ? parsed.applications : [],
    assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
  };
}

function seedFromDemo() {
  const seed = JSON.parse(readFileSync(seedPath(), "utf8"));
  const users = [];
  for (const u of seed.users || []) {
    const password = u.demoPassword;
    if (!password) throw new Error(`seed user ${u.email} is missing demoPassword`);
    users.push({
      id: u.id,
      email: u.email,
      role: u.role,
      passwordHash: hashPassword(password),
      example: true,
      createdAt: u.createdAt || nowIso(),
    });
  }
  return {
    users,
    profiles: (seed.profiles || []).map((p) => ({ ...p, example: true })),
    roles: (seed.roles || []).map((r) => ({ ...r, example: true })),
    applications: (seed.applications || []).map((a) => ({ ...a, example: true })),
    assessments: (seed.assessments || []).map((a) => ({ ...a, example: true })),
  };
}

export function loadStore() {
  return withLock(() => {
    const existing = readRaw();
    if (existing) return existing;
    const seeded = seedFromDemo();
    atomicWrite(storePath(), seeded);
    return seeded;
  });
}

export function saveStore(next) {
  return withLock(() => {
    atomicWrite(storePath(), next);
    return next;
  });
}

export function mutateStore(mutator) {
  return withLock(() => {
    const current = readRaw() || seedFromDemo();
    const next = mutator(current) || current;
    atomicWrite(storePath(), next);
    return next;
  });
}

export function resetStore() {
  return withLock(() => {
    const seeded = seedFromDemo();
    atomicWrite(storePath(), seeded);
    return seeded;
  });
}

export function getOrCreateSecret() {
  const path = secretPath();
  if (existsSync(path)) return readFileSync(path, "utf8").trim();
  mkdirSync(dirname(path), { recursive: true });
  const secret = randomBytes(32).toString("hex");
  writeFileSync(path, secret, { encoding: "utf8", mode: 0o600 });
  return secret;
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    example: Boolean(user.example),
    createdAt: user.createdAt,
  };
}

export function findUserByEmail(store, email) {
  const needle = String(email || "").trim().toLowerCase();
  return store.users.find((u) => u.email.toLowerCase() === needle) || null;
}

export function findUserById(store, id) {
  return store.users.find((u) => u.id === id) || null;
}

export function findProfile(store, userId) {
  return store.profiles.find((p) => p.userId === userId) || null;
}

export function assessmentsFor(store, userId) {
  return store.assessments.filter((a) => a.userId === userId);
}

export function vettingFor(store, userId) {
  const profile = findProfile(store, userId) || emptyProfile(userId);
  return evaluateVetting(profile, assessmentsFor(store, userId));
}

export function emptyProfile(userId) {
  return {
    userId,
    fullName: "",
    headline: "",
    location: "",
    summary: "",
    skills: [],
    targetRoles: [],
    linkedin: "",
    github: "",
    experience: [],
    example: false,
  };
}

export function authenticate(store, email, password) {
  const user = findUserByEmail(store, email);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return user;
}

export function registerUser({ email, password, role, fullName }) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (String(password || "").length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }
  if (role !== "seeker" && role !== "hiring") {
    return { ok: false, error: "Choose job seeker or hiring manager." };
  }
  /** @type {{ok: false, error: string, user?: undefined} | {ok: true, user: object, error?: undefined}} */
  let created = { ok: false, error: "Could not create the account." };
  mutateStore((store) => {
    if (findUserByEmail(store, normalized)) {
      created = { ok: false, error: "An account with that email already exists." };
      return store;
    }
    const user = {
      id: newId("usr"),
      email: normalized,
      role,
      passwordHash: hashPassword(password),
      example: false,
      createdAt: nowIso(),
    };
    store.users.push(user);
    if (role === "seeker") {
      store.profiles.push({
        ...emptyProfile(user.id),
        fullName: String(fullName || "").trim(),
        email: normalized,
      });
    }
    created = { ok: true, user };
    return store;
  });
  return created;
}

export function upsertProfile(userId, patch) {
  let profile = null;
  mutateStore((store) => {
    const idx = store.profiles.findIndex((p) => p.userId === userId);
    const current = idx >= 0 ? store.profiles[idx] : emptyProfile(userId);
    profile = {
      ...current,
      ...patch,
      userId,
      example: Boolean(current.example) && patch.example !== false,
      updatedAt: nowIso(),
    };
    if (idx >= 0) store.profiles[idx] = profile;
    else store.profiles.push(profile);
    return store;
  });
  return profile;
}

export function recordAssessment(userId, result, subject) {
  let row = null;
  mutateStore((store) => {
    row = {
      id: newId("asm"),
      userId,
      subject: subject || "listed-skills",
      scorePct: result.scorePct,
      passed: result.passed,
      total: result.total,
      correct: result.correct,
      at: nowIso(),
      example: false,
    };
    store.assessments.push(row);
    return store;
  });
  return row;
}

export function createRole(hiringUserId, fields) {
  /** @type {object} */
  let role = { id: "" };
  mutateStore((store) => {
    role = {
      id: newId("role"),
      hiringUserId,
      title: String(fields.title || "").trim(),
      company: String(fields.company || "").trim(),
      location: String(fields.location || "").trim(),
      workMode: String(fields.workMode || "unspecified").trim(),
      summary: String(fields.summary || "").trim(),
      description: String(fields.description || "").trim(),
      requirements: Array.isArray(fields.requirements)
        ? fields.requirements.map((r) => String(r).trim()).filter(Boolean)
        : String(fields.requirementsText || "")
          .split(/\n+/)
          .map((r) => r.replace(/^[-*]\s*/, "").trim())
          .filter(Boolean),
      example: false,
      createdAt: nowIso(),
    };
    store.roles.push(role);
    return store;
  });
  return role;
}

export function expressInterest({ seekerUserId, roleId, note }) {
  const store = loadStore();
  const role = store.roles.find((r) => r.id === roleId);
  if (!role) return { ok: false, error: "That role was not found." };
  const profile = findProfile(store, seekerUserId);
  if (!profile) return { ok: false, error: "Complete your profile before expressing interest." };
  const vetting = evaluateVetting(profile, assessmentsFor(store, seekerUserId));
  if (!vetting.vetted) {
    return {
      ok: false,
      error: "Only vetted profiles can express interest. Complete the required checks on your profile first.",
    };
  }
  const existing = store.applications.find(
    (a) => a.seekerUserId === seekerUserId && a.roleId === roleId,
  );
  if (existing) return { ok: true, application: existing, duplicate: true };

  let application = null;
  mutateStore((s) => {
    application = {
      id: newId("app"),
      seekerUserId,
      roleId,
      hiringUserId: role.hiringUserId,
      note: String(note || "").trim().slice(0, 500),
      status: "interested",
      example: false,
      createdAt: nowIso(),
    };
    s.applications.push(application);
    return s;
  });
  return { ok: true, application };
}

export function listOpenRoles() {
  return loadStore().roles.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function listRolesForHiring(hiringUserId) {
  return listOpenRoles().filter((r) => r.hiringUserId === hiringUserId);
}

/**
 * Vetted candidates ranked for a role, with why-fit from jd-skill-gap.
 * Example records stay labeled.
 */
export function leadsForRole(roleId) {
  const store = loadStore();
  const role = store.roles.find((r) => r.id === roleId);
  if (!role) return { role: null, leads: [] };
  const leads = [];
  for (const profile of store.profiles) {
    const user = findUserById(store, profile.userId);
    if (!user || user.role !== "seeker") continue;
    const vetting = evaluateVetting(profile, assessmentsFor(store, user.id));
    if (!vetting.vetted) continue;
    const match = matchCandidateToRole(profile, role);
    const application = store.applications.find(
      (a) => a.seekerUserId === user.id && a.roleId === role.id,
    );
    const row = {
      user: publicUser(user),
      profile: publicProfile(profile),
      vetting,
      match,
      application: application || null,
    };
    // High-signal: inbound interest always shows; passive matches need overlap.
    if (!row.application && row.match.covered === 0 && row.match.titleFit < 0.3) continue;
    leads.push(row);
  }
  leads.sort((a, b) => {
    const interest = Number(Boolean(b.application)) - Number(Boolean(a.application));
    if (interest) return interest;
    return b.match.score - a.match.score;
  });
  return { role, leads };
}

export function publicProfile(profile) {
  if (!profile) return null;
  const { userId, fullName, headline, location, summary, skills, targetRoles, linkedin, github, experience, example } = profile;
  return { userId, fullName, headline, location, summary, skills, targetRoles, linkedin, github, experience, example: Boolean(example) };
}

export function applicationsForSeeker(seekerUserId) {
  const store = loadStore();
  return store.applications
    .filter((a) => a.seekerUserId === seekerUserId)
    .map((a) => ({
      ...a,
      role: store.roles.find((r) => r.id === a.roleId) || null,
    }));
}

export { emptyStore, verifyPassword };
