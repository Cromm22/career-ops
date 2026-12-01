/**
 * Persistence for the marketplace JSON document.
 *
 * Local default: marketplace/.data/store.json (or CAREER_OPS_MARKETPLACE_DATA).
 * On Vercel the function filesystem is ephemeral, so when
 * BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID is set the same JSON lives in a
 * private Blob object. Writes use ifMatch + retries so a stale ETag does not
 * fail a resume upload.
 */

import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { dataDir, storePath } from "./paths.mjs";

const BLOB_PATHNAME = "marketplace-store.json";
const BLOB_WRITE_ATTEMPTS = 6;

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
 * HTTP ETags are quoted (`"abc"`) and sometimes weak (`W/"abc"`). The Blob
 * put() ifMatch header expects the store's raw ETag from head(), so strip
 * decoration before sending.
 * @param {unknown} etag
 * @returns {string | null}
 */
export function normalizeBlobEtag(etag) {
  if (etag == null) return null;
  let value = String(etag).trim();
  if (!value) return null;
  if (/^W\//i.test(value)) value = value.slice(2).trim();
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    value = value.slice(1, -1);
  }
  return value || null;
}

function errorName(err) {
  return err && typeof err === "object" && "name" in err ? String(err.name) : "";
}

function errorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}

export function isBlobNotFound(err) {
  const name = errorName(err);
  const message = errorMessage(err);
  return name === "BlobNotFoundError" || /404|not found|does not exist/i.test(message);
}

export function isBlobEtagMismatch(err) {
  const name = errorName(err);
  const message = errorMessage(err);
  return name === "BlobPreconditionFailedError" || /etag mismatch|precondition failed/i.test(message);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Read-modify-write with a fresh read on every attempt. Used by the Blob
 * backend and covered by unit tests with a fake store.
 *
 * @param {(current: object) => object} mutator
 * @param {{
 *   seed: () => object,
 *   read: () => Promise<{ doc: object, etag: string | null } | null>,
 *   write: (doc: object, etag: string | null) => Promise<unknown>,
 *   isConflict?: (err: unknown) => boolean,
 *   attempts?: number,
 *   pause?: (attempt: number) => Promise<void>,
 * }} opts
 */
export async function optimisticMutate(mutator, opts) {
  const attempts = opts.attempts ?? BLOB_WRITE_ATTEMPTS;
  const isConflict = opts.isConflict || isBlobEtagMismatch;
  let lastErr = null;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const existing = await opts.read();
    const current = existing ? structuredClone(existing.doc) : opts.seed();
    const next = mutator(current) || current;
    try {
      await opts.write(next, existing?.etag || null);
      return next;
    } catch (err) {
      lastErr = err;
      if (isConflict(err) && attempt < attempts - 1) {
        if (opts.pause) await opts.pause(attempt);
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error("Could not persist the marketplace store after Blob write conflicts.");
}

/**
 * head() talks to the Blob API (canonical ETag). get() with useCache: false
 * reads origin content, not a CDN copy. Prefer the API ETag for ifMatch.
 * @returns {Promise<{ doc: ReturnType<typeof normalize>, etag: string | null } | null>}
 */
async function readBlobRaw() {
  const { get, head } = await import("@vercel/blob");
  let apiEtag = null;
  try {
    const meta = await head(BLOB_PATHNAME);
    apiEtag = normalizeBlobEtag(meta?.etag);
  } catch (err) {
    if (isBlobNotFound(err)) return null;
    throw err;
  }

  const result = await get(BLOB_PATHNAME, {
    access: "private",
    useCache: false,
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
  });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const text = await new Response(result.stream).text();
  if (!text.trim()) return null;
  const headerEtag = normalizeBlobEtag(result.blob?.etag);
  return {
    doc: normalize(JSON.parse(text)),
    etag: apiEtag || headerEtag,
  };
}

/**
 * @param {object} doc
 * @param {string | null} [etag]
 */
async function writeBlobRaw(doc, etag) {
  const { put } = await import("@vercel/blob");
  const match = normalizeBlobEtag(etag);
  await put(BLOB_PATHNAME, JSON.stringify(doc, null, 2) + "\n", {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    // Store JSON must not sit in the CDN: ifMatch is useless against a cached GET.
    cacheControlMaxAge: 0,
    contentType: "application/json",
    ...(match ? { ifMatch: match } : {}),
  });
}

function blobPause(attempt) {
  return sleep(40 * 2 ** attempt);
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
    try {
      await writeBlobRaw(seeded, null);
      return seeded;
    } catch (err) {
      const raced = await readBlobRaw();
      if (raced) return raced.doc;
      throw err;
    }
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
    return optimisticMutate(() => next, {
      seed: () => next,
      read: readBlobRaw,
      write: writeBlobRaw,
      isConflict: isBlobEtagMismatch,
      attempts: BLOB_WRITE_ATTEMPTS,
      pause: blobPause,
    });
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
    return optimisticMutate(mutator, {
      seed,
      read: readBlobRaw,
      write: writeBlobRaw,
      isConflict: isBlobEtagMismatch,
      attempts: BLOB_WRITE_ATTEMPTS,
      pause: blobPause,
    });
  }
  return withFileLock(() => {
    const current = readFileRaw() || seed();
    const next = mutator(current) || current;
    atomicWrite(storePath(), next);
    return next;
  });
}
