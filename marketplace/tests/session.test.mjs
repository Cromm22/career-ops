import { test } from "node:test";
import assert from "node:assert/strict";
import { signSession, verifySession } from "../src/lib/session.mjs";

const secret = "test-secret-not-for-production";

test("a signed session round-trips", () => {
  const token = signSession({ userId: "usr_1", role: "seeker", email: "a@example.com" }, secret);
  const parsed = verifySession(token, secret);
  assert.equal(parsed.userId, "usr_1");
  assert.equal(parsed.role, "seeker");
});

test("a tampered session is rejected", () => {
  const token = signSession({ userId: "usr_1", role: "seeker", email: "a@example.com" }, secret);
  const [body] = token.split(".");
  const tampered = `${body}.AAAA`;
  assert.equal(verifySession(tampered, secret), null);
  assert.equal(verifySession(token, "other-secret"), null);
  assert.equal(verifySession("", secret), null);
});
