#!/usr/bin/env node
// Thin launcher: bind loopback by default (same access-control idea as web/).
// This tree is excluded from the core updater (validate-system-paths-coverage.mjs
// EXCLUDE_PREFIXES), so it must not import core helpers.

import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

process.env.NEXT_TELEMETRY_DISABLED = "1";

const requireHere = createRequire(import.meta.url);
const [command, ...extra] = process.argv.slice(2);
const cwd = dirname(fileURLToPath(import.meta.url));

if (!command || !["dev", "start"].includes(command)) {
  console.error("Usage: node server.mjs <dev|start> [...next args]");
  process.exit(1);
}

const hasHost = extra.some((a) => a === "-H" || a === "--hostname" || a.startsWith("--hostname="));
const hasPort = extra.some((a) => a === "-p" || a === "--port" || a.startsWith("--port="));
const args = [command, ...extra];
if (!hasHost) args.push("-H", "127.0.0.1");
if (!hasPort) args.push("-p", process.env.PORT || "3001");

if (!hasHost) {
  console.error("career-ops marketplace: binding 127.0.0.1 — loopback only.");
} else {
  console.error("career-ops marketplace: -H/--hostname supplied, so next chooses the bind.");
}

let nextEntry;
try {
  const manifest = requireHere.resolve("next/package.json");
  nextEntry = join(dirname(manifest), requireHere(manifest).bin.next);
} catch (err) {
  console.error("career-ops marketplace: next is not installed. Run npm ci in marketplace/.");
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}

const child = spawn(process.execPath, [nextEntry, ...args], {
  cwd,
  stdio: "inherit",
  env: process.env,
});
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
