import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MARKETPLACE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function marketplaceRoot() {
  return MARKETPLACE_ROOT;
}

export function dataDir() {
  const override = process.env.CAREER_OPS_MARKETPLACE_DATA?.trim();
  if (!override && process.env.VERCEL) {
    throw new Error(
      "The local JSON store is not available on Vercel. Connect a private Blob store to the project.",
    );
  }
  const dir = override || join(MARKETPLACE_ROOT, ".data");
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function storePath() {
  return join(dataDir(), "store.json");
}

export function secretPath() {
  return join(dataDir(), "secret");
}

export function seedPath() {
  return join(MARKETPLACE_ROOT, "seeds", "demo.json");
}
