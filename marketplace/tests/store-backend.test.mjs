import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isBlobEtagMismatch,
  normalizeBlobEtag,
  optimisticMutate,
} from "../src/lib/store-backend.mjs";

test("normalizeBlobEtag strips HTTP quoting so ifMatch matches head()", () => {
  assert.equal(normalizeBlobEtag('"abc123"'), "abc123");
  assert.equal(normalizeBlobEtag('W/"abc123"'), "abc123");
  assert.equal(normalizeBlobEtag("abc123"), "abc123");
  assert.equal(normalizeBlobEtag("  "), null);
  assert.equal(normalizeBlobEtag(null), null);
});

test("isBlobEtagMismatch recognizes the SDK error and the production message", () => {
  const err = new Error("Vercel Blob: Precondition failed: ETag mismatch.");
  err.name = "BlobPreconditionFailedError";
  assert.equal(isBlobEtagMismatch(err), true);
  assert.equal(isBlobEtagMismatch(new Error("network down")), false);
});

test("optimisticMutate writes without ifMatch when the blob does not exist yet", async () => {
  const writes = [];
  const next = await optimisticMutate(
    (doc) => {
      doc.ok = true;
      return doc;
    },
    {
      seed: () => ({ ok: false }),
      read: async () => null,
      write: async (doc, etag) => {
        writes.push({ doc, etag });
      },
      attempts: 3,
    },
  );
  assert.equal(next.ok, true);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].etag, null);
});

test("optimisticMutate re-reads a fresh ETag after a mismatch and then succeeds", async () => {
  const reads = [];
  const writes = [];
  let version = 1;
  const next = await optimisticMutate(
    (doc) => {
      doc.n = (doc.n || 0) + 1;
      return doc;
    },
    {
      seed: () => ({ n: 0 }),
      read: async () => {
        reads.push(version);
        return { doc: { n: version }, etag: `etag-${version}` };
      },
      write: async (doc, etag) => {
        writes.push({ n: doc.n, etag });
        if (etag === "etag-1") {
          version = 2;
          const err = new Error("Vercel Blob: Precondition failed: ETag mismatch.");
          err.name = "BlobPreconditionFailedError";
          throw err;
        }
      },
      attempts: 4,
      pause: async () => {},
    },
  );
  assert.equal(next.n, 3);
  assert.deepEqual(reads, [1, 2]);
  assert.equal(writes.length, 2);
  assert.equal(writes[0].etag, "etag-1");
  assert.equal(writes[1].etag, "etag-2");
});

test("optimisticMutate gives up after repeated ETag mismatches", async () => {
  let calls = 0;
  await assert.rejects(
    () =>
      optimisticMutate((doc) => doc, {
        seed: () => ({}),
        read: async () => ({ doc: {}, etag: "stale" }),
        write: async () => {
          calls += 1;
          const err = new Error("Vercel Blob: Precondition failed: ETag mismatch.");
          err.name = "BlobPreconditionFailedError";
          throw err;
        },
        attempts: 3,
        pause: async () => {},
      }),
    /ETag mismatch/,
  );
  assert.equal(calls, 3);
});
