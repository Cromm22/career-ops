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
  vettingFor,
  leadsForRole,
  expressInterest,
  findProfile,
  getOrCreateSecret,
} = await import("../src/lib/store.mjs");
const { usesBlobStore } = await import("../src/lib/store-backend.mjs");

beforeEach(async () => {
  await resetStore();
});

test("first load seeds labeled example users, not real people", async () => {
  const store = await loadStore();
  assert.ok(store.users.every((u) => u.example === true));
  assert.ok(store.profiles.every((p) => p.example === true));
  assert.ok(store.roles.every((r) => r.example === true));
  assert.ok(store.users.every((u) => u.passwordHash && !u.demoPassword));
});

test("demo credentials authenticate", async () => {
  const store = await loadStore();
  const seeker = authenticate(store, "jordan@example.com", "example-seeker");
  const hiring = authenticate(store, "hiring@example.com", "example-hiring");
  assert.equal(seeker.role, "seeker");
  assert.equal(hiring.role, "hiring");
  assert.equal(authenticate(store, "jordan@example.com", "wrong-password"), null);
});

test("Jordan is vetted; Riley is not", async () => {
  const store = await loadStore();
  const jordan = vettingFor(store, "usr_seeker_jordan");
  const riley = vettingFor(store, "usr_seeker_riley");
  assert.equal(jordan.vetted, true);
  assert.equal(riley.vetted, false);
});

test("hiring leads for the ML role include Jordan and exclude Riley", async () => {
  const { leads } = await leadsForRole("role_northwind_ml");
  const ids = leads.map((l) => l.user.id);
  assert.ok(ids.includes("usr_seeker_jordan"));
  assert.ok(!ids.includes("usr_seeker_riley"));
  const jordan = leads.find((l) => l.user.id === "usr_seeker_jordan");
  assert.ok(jordan.match.score >= 3, `Jordan ML score ${jordan.match.score}`);
  assert.equal(jordan.profile.example, true);
  assert.ok(jordan.application, "seeded interest should surface on the lead");
  assert.ok(!ids.includes("usr_seeker_sam") || leads.find((l) => l.user.id === "usr_seeker_sam").match.covered > 0);
});

test("unvetted seekers cannot express interest", async () => {
  const result = await expressInterest({
    seekerUserId: "usr_seeker_riley",
    roleId: "role_northwind_backend",
    note: "hi",
  });
  assert.equal(result.ok, false);
  assert.match(result.error, /vetted/i);
});

test("signup creates a non-example seeker", async () => {
  const result = await registerUser({
    email: "new.person@example.com",
    password: "a-real-enough-password",
    role: "seeker",
    fullName: "New Person",
  });
  assert.equal(result.ok, true);
  assert.equal(result.user.example, false);
  const store = await loadStore();
  const profile = findProfile(store, result.user.id);
  assert.equal(profile.fullName, "New Person");
  assert.equal(profile.example, false);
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
