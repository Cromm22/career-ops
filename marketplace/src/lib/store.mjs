/**
 * Vettd store.
 *
 * JSON is still the document shape. Locally that file lives in
 * marketplace/.data/ (gitignored). On Vercel it is the same JSON in a
 * private Blob. First run copies seeds/demo.json and hashes demo passwords.
 * Example records keep `example: true`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname } from "node:path";
import demoSeed from "../../seeds/demo.json" with { type: "json" };
import { hashPassword, verifyPassword } from "./passwords.mjs";
import { newId, nowIso } from "./ids.mjs";
import { secretPath } from "./paths.mjs";
import { loadDocument, mutateDocument, saveDocument } from "./store-backend.mjs";

const emptyStore = () => ({
  users: [],
  profiles: [],
  roles: [],
});

export function emptyProfile(userId) {
  return {
    userId,
    fullName: "",
    email: "",
    cvText: "",
    cvFileName: "",
    linkedin: "",
    workLocations: [],
    workModes: [],
    compFloorUsd: null,
    levels: [],
    prioritize: [],
    avoid: [],
    companySizes: [],
    onboardingStep: 1,
    onboardingComplete: false,
    tailored: {},
    example: false,
  };
}

function seedFromDemo() {
  const seed = demoSeed;
  const users = [];
  for (const u of seed.users || []) {
    const password = u.demoPassword;
    if (!password) throw new Error(`seed user ${u.email} is missing demoPassword`);
    users.push({
      id: u.id,
      email: u.email,
      role: "seeker",
      passwordHash: hashPassword(password),
      example: true,
      createdAt: u.createdAt || nowIso(),
    });
  }
  return {
    users,
    profiles: (seed.profiles || []).map((p) => ({
      ...emptyProfile(p.userId),
      ...p,
      example: true,
    })),
    roles: (seed.roles || []).map((r) => ({ ...r, example: true })),
  };
}

export async function loadStore() {
  return loadDocument({ seed: seedFromDemo });
}

export async function saveStore(next) {
  return saveDocument(next);
}

export async function mutateStore(mutator) {
  return mutateDocument(mutator, { seed: seedFromDemo });
}

export async function resetStore() {
  const seeded = seedFromDemo();
  return saveDocument(seeded);
}

export function getOrCreateSecret() {
  const fromEnv = process.env.MARKETPLACE_SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.VERCEL) {
    throw new Error("MARKETPLACE_SESSION_SECRET must be set on Vercel (do not write a secret file on the serverless filesystem).");
  }
  const path = secretPath();
  if (existsSync(path)) return readFileSync(path, "utf8").trim();
  mkdirSync(dirname(path), { recursive: true });
  const secret = randomBytes(32).toString("hex");
  writeFileSync(path, secret, { encoding: "utf8", mode: 0o600 });
  return secret;
}

/**
 * @param {object | null | undefined} user
 * @returns {{id: string, email: string, role: 'seeker', example: boolean, createdAt?: string} | null}
 */
export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    role: "seeker",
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

/**
 * @param {object} store
 * @param {string} userId
 * @returns {import('./marketplace-types').Profile | null}
 */
export function findProfile(store, userId) {
  return store.profiles.find((p) => p.userId === userId) || null;
}

export function authenticate(store, email, password) {
  const user = findUserByEmail(store, email);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return user;
}

export async function registerUser({ email, password, fullName }) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (String(password || "").length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }
  /** @type {{ok: false, error: string, user?: undefined} | {ok: true, user: object, error?: undefined}} */
  let created = { ok: false, error: "Could not create the account." };
  await mutateStore((store) => {
    if (findUserByEmail(store, normalized)) {
      created = { ok: false, error: "An account with that email already exists." };
      return store;
    }
    const user = {
      id: newId("usr"),
      email: normalized,
      role: "seeker",
      passwordHash: hashPassword(password),
      example: false,
      createdAt: nowIso(),
    };
    store.users.push(user);
    store.profiles.push({
      ...emptyProfile(user.id),
      fullName: String(fullName || "").trim(),
      email: normalized,
    });
    created = { ok: true, user };
    return store;
  });
  return created;
}

export async function upsertProfile(userId, patch) {
  let profile = null;
  await mutateStore((store) => {
    const idx = store.profiles.findIndex((p) => p.userId === userId);
    const current = idx >= 0 ? store.profiles[idx] : emptyProfile(userId);
    const { example: _ignored, ...rest } = patch || {};
    profile = {
      ...current,
      ...rest,
      userId,
      example: Boolean(current.example),
      updatedAt: nowIso(),
    };
    if (idx >= 0) store.profiles[idx] = profile;
    else store.profiles.push(profile);
    return store;
  });
  return profile;
}

export async function saveTailoredDrafts(userId, drafts) {
  let profile = null;
  await mutateStore((store) => {
    const idx = store.profiles.findIndex((p) => p.userId === userId);
    const current = idx >= 0 ? store.profiles[idx] : emptyProfile(userId);
    const tailored = { ...(current.tailored || {}) };
    for (const [roleId, draft] of Object.entries(drafts || {})) {
      tailored[roleId] = draft;
    }
    profile = {
      ...current,
      tailored,
      userId,
      example: Boolean(current.example),
      updatedAt: nowIso(),
    };
    if (idx >= 0) store.profiles[idx] = profile;
    else store.profiles.push(profile);
    return store;
  });
  return profile;
}

/**
 * @returns {Promise<import('./marketplace-types').Role[]>}
 */
export async function listOpenRoles() {
  const store = await loadStore();
  return store.roles.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export { emptyStore, verifyPassword };
