import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const sandbox = mkdtempSync(join(tmpdir(), "marketplace-store-"));
process.env.CAREER_OPS_MARKETPLACE_DATA = sandbox;

const {
  loadStore,
  resetStore,
  registerUser,
  authenticate,
  findProfile,
  getOrCreateSecret,
  listOpenRoles,
} = await import("../src/lib/store.mjs");
const { usesBlobStore } = await import("../src/lib/store-backend.mjs");
const { onboardingComplete } = await import("../src/lib/onboarding.mjs");
const { rankRolesForSeeker } = await import("../src/lib/rank.mjs");

beforeEach(async () => {
  await resetStore();
});

test("first load seeds a labeled example seeker, not real people", async () => {
  const store = await loadStore();
  assert.ok(store.users.length >= 1);
  assert.ok(store.users.every((u) => u.example === true));
  assert.ok(store.users.every((u) => u.role === "seeker"));
  assert.ok(store.profiles.every((p) => p.example === true));
  assert.ok(store.roles.every((r) => r.example === true));
  assert.ok(store.users.every((u) => u.passwordHash && !u.demoPassword));
  assert.equal(store.users.some((u) => /hiring@/i.test(u.email)), false);
});

test("demo credentials authenticate", async () => {
  const store = await loadStore();
  const seeker = authenticate(store, "jordan@example.com", "example-seeker");
  assert.equal(seeker.role, "seeker");
  assert.equal(authenticate(store, "jordan@example.com", "wrong-password"), null);
  assert.equal(authenticate(store, "hiring@example.com", "example-hiring"), null);
});

test("Jordan has a completed example onboarding with CV text", async () => {
  const store = await loadStore();
  const profile = findProfile(store, "usr_seeker_jordan");
  assert.equal(onboardingComplete(profile), true);
  assert.match(profile.cvText, /PyTorch/);
  assert.equal(profile.example, true);
});

test("Jordan's CV scores higher on the ML role than the design role", async () => {
  const store = await loadStore();
  const profile = findProfile(store, "usr_seeker_jordan");
  const roles = await listOpenRoles();
  const ranked = rankRolesForSeeker(profile, roles);
  assert.ok(ranked.length >= 2);
  const ml = ranked.find((r) => r.role.id === "role_northwind_ml");
  const design = ranked.find((r) => r.role.id === "role_harbor_design");
  assert.ok(ml, "ML role should remain after filters");
  assert.ok(design);
  assert.ok(ml.score > design.score, `expected ML ${ml.score} > design ${design.score}`);
  assert.equal(ranked[0].role.id, ml.role.id);
});

test("signup creates a non-example seeker who still needs onboarding", async () => {
  const result = await registerUser({
    email: "new.person@example.com",
    password: "a-real-enough-password",
    fullName: "New Person",
  });
  assert.equal(result.ok, true);
  assert.equal(result.user.example, false);
  const store = await loadStore();
  const profile = findProfile(store, result.user.id);
  assert.equal(profile.fullName, "New Person");
  assert.equal(profile.example, false);
  assert.equal(onboardingComplete(profile), false);
});

test("session secret prefers MARKETPLACE_SESSION_SECRET", () => {
  const previous = process.env.MARKETPLACE_SESSION_SECRET;
  process.env.MARKETPLACE_SESSION_SECRET = "env-secret-for-tests-only";
  try {
    assert.equal(getOrCreateSecret(), "env-secret-for-tests-only");
    assert.equal(usesBlobStore(), false);
  } finally {
    if (previous === undefined) delete process.env.MARKETPLACE_SESSION_SECRET;
    else process.env.MARKETPLACE_SESSION_SECRET = previous;
  }
});

after(() => {
  rmSync(sandbox, { recursive: true, force: true });
});
