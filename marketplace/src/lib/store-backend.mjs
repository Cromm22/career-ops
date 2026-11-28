/**
 * Persistence for the marketplace JSON document.
 *
 * Local default: marketplace/.data/store.json (or CAREER_OPS_MARKETPLACE_DATA).
 * On Vercel the function filesystem is ephemeral, so when
 * BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID is set the same JSON lives in a
 * private Blob object. Concurrent Blob writes are last-write-wins (MVP).
 */

import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { dataDir, storePath } from "./paths.mjs";

const BLOB_PATHNAME = "marketplace-store.json";

export function usesBlobStore() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim() || process.env.BLOB_STORE_ID?.trim());
}

export function assertPersistentStoreConfigured() {
  if (process.env.VERCEL && !usesBlobStore()) {
    throw new Error(
      "Vercel deploys need a private Blob store. Connect one to the project (sets BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID).",
    );
  }
}

function normalize(parsed) {
  if (!parsed || typeof parsed !== "object") throw new Error("marketplace store is not an object");
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
    roles: Array.isArray(parsed.roles) ? parsed.roles : [],
    applications: Array.isArray(parsed.applications) ? parsed.applications : [],
    assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
  };
}

function withFileLock(fn) {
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

function readFileRaw() {
  const path = storePath();
  if (!existsSync(path)) return null;
  return normalize(JSON.parse(readFileSync(path, "utf8")));
}

/**
 * @returns {Promise<{ doc: ReturnType<typeof normalize>, etag: string | null } | null>}
 */
async function readBlobRaw() {
  const { get } = await import("@vercel/blob");
  try {
    const result = await get(BLOB_PATHNAME, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const text = await new Response(result.stream).text();
    if (!text.trim()) return null;
    return { doc: normalize(JSON.parse(text)), etag: result.blob?.etag || null };
  } catch (err) {
    const name = err && typeof err === "object" && "name" in err ? err.name : "";
    const message = err instanceof Error ? err.message : String(err);
    if (name === "BlobNotFoundError" || /404|not found|does not exist/i.test(message)) return null;
    throw err;
  }
}

/**
 * @param {object} doc
 * @param {string | null} [etag]
 */
async function writeBlobRaw(doc, etag) {
  const { put } = await import("@vercel/blob");
  await put(BLOB_PATHNAME, JSON.stringify(doc, null, 2) + "\n", {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
    contentType: "application/json",
    ...(etag ? { ifMatch: etag } : {}),
  });
}

/**
 * @param {{ seed: () => object }} opts
 */
export async function loadDocument({ seed }) {
  assertPersistentStoreConfigured();
  if (usesBlobStore()) {
    const existing = await readBlobRaw();
    if (existing) return existing.doc;
    const seeded = seed();
    await writeBlobRaw(seeded, null);
    return seeded;
  }
  return withFileLock(() => {
    const existing = readFileRaw();
    if (existing) return existing;
    const seeded = seed();
    atomicWrite(storePath(), seeded);
    return seeded;
  });
}

/**
 * @param {object} next
 */
export async function saveDocument(next) {
  assertPersistentStoreConfigured();
  if (usesBlobStore()) {
    const existing = await readBlobRaw();
    await writeBlobRaw(next, existing?.etag || null);
    return next;
  }
  return withFileLock(() => {
    atomicWrite(storePath(), next);
    return next;
  });
}

/**
 * @param {(current: object) => object} mutator
 * @param {{ seed: () => object }} opts
 */
export async function mutateDocument(mutator, { seed }) {
  assertPersistentStoreConfigured();
  if (usesBlobStore()) {
    const { BlobPreconditionFailedError } = await import("@vercel/blob");
    for (let attempt = 0; attempt < 6; attempt++) {
      const existing = await readBlobRaw();
      const current = existing ? structuredClone(existing.doc) : seed();
      const next = mutator(current) || current;
      try {
        await writeBlobRaw(next, existing?.etag || null);
        return next;
      } catch (err) {
        if (err instanceof BlobPreconditionFailedError && attempt < 5) continue;
        throw err;
      }
    }
    throw new Error("Could not persist the marketplace store after Blob write conflicts.");
  }
  return withFileLock(() => {
    const current = readFileRaw() || seed();
    const next = mutator(current) || current;
    atomicWrite(storePath(), next);
    return next;
  });
}
