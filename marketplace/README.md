# career-ops marketplace (experimental MVP)

A **two-sided career marketplace** built on this repository: job seekers find and express interest in roles; hiring managers post openings and see **vetted** candidate leads, with an inspectable reason each one fits.

It is **not** the local-first dashboard in `web/`. That app is a view over one person's `cv.md` and tracker. This app is a small multi-user product with its own JSON store. It does not ship through `update-system.mjs`.

> Status: local MVP, deployable as a Vercel preview. Auth is cookie sessions + scrypt, not production-hardened. Example people and companies are labeled **Example data**. The serverless filesystem does not persist writes — production/preview data lives in Vercel Blob.

## What the repo already did

career-ops is a local AI job-search agent: scan public ATS boards, evaluate a posting (Blocks A–F, 1–5), tailor a CV, track applications. Scoring and skill extraction live in the core (`jd-skill-gap.mjs`, `skill-extract.mjs`, `modes/oferta.md`). The existing `web/` UI orchestrates those files for a single user on loopback.

This MVP reuses the **zero-LLM skill classifier** for overlap scores. It does **not** run a full A–F evaluation (that needs an AI CLI and writes a report). The UI says so next to every number.

## Quick start

Requires Node 22.13+ (same floor as career-ops).

```bash
cd marketplace
npm ci
npm test
npm run build
npm start
```

Open http://localhost:3001 (loopback only). `npm run dev` is the Turbopack dev server on the same port.

To point the JSON store at a throwaway directory (local only):

```bash
CAREER_OPS_MARKETPLACE_DATA=/tmp/marketplace-data npm start
```

Reset demo data:

```bash
npm run reset-data
```

## Deploy on Vercel (preview)

The Next.js app lives in `marketplace/`. Matching still imports `jd-skill-gap.mjs` from the repo root, so the Vercel project **must include files outside the root directory**.

### Project settings

| Setting | Value |
|---------|--------|
| Framework | Next.js |
| Root Directory | `marketplace` |
| Include source files outside Root Directory | **On** |
| Install command | `npm ci` (default) |
| Build command | `next build` (default) |
| Node.js | 22.x |

Do **not** use `npm start` / `server.mjs` on Vercel. That launcher binds loopback for local use. The Next.js framework preset is the deploy path.

### Environment variables

| Name | Target | Notes |
|------|--------|--------|
| `MARKETPLACE_SESSION_SECRET` | Production, Preview, Development | Random 32+ byte hex/string. Required. Sessions cannot be signed from a file on the serverless filesystem. |
| `BLOB_READ_WRITE_TOKEN` | set by connecting Blob | Created when you connect a **private** Blob store to the project. |
| `BLOB_STORE_ID` | set by connecting Blob | Same connection. Either this or the token selects the Blob backend. |

Optional local-only: `CAREER_OPS_MARKETPLACE_DATA` (directory for `store.json`). Ignored on Vercel once Blob is connected.

### Blob store

1. Vercel dashboard → Storage → Create Blob store, **private** access.
2. Connect it to this project (Preview + Production).
3. Redeploy. The first request seeds labeled example accounts into the Blob object `marketplace-store.json`.

Without Blob, a Vercel deploy will fail at runtime with a clear error rather than pretending `/tmp` is a database.

### Git

Connect `Cromm22/career-ops` (or your fork). Preview deploys track the PR branch. After the Git link exists, pushes to this branch create previews automatically.

### Example accounts (fictional)

| Side | Email | Password | Notes |
|------|-------|----------|--------|
| Job seeker (vetted) | `jordan@example.com` | `example-seeker` | Complete example profile + passing quiz |
| Job seeker (vetted) | `sam@example.com` | `example-seeker` | Designer example |
| Job seeker (not vetted) | `riley@example.com` | `example-seeker` | Incomplete on purpose — hidden from leads |
| Hiring manager | `hiring@example.com` | `example-hiring` | Northwind Labs example roles |
| Hiring manager | `harbor@example.com` | `example-hiring` | Harbor Health example roles |

Do not reuse a real password. Hashes live in `marketplace/.data/store.json` locally, or in the private Blob object on Vercel.

## Flows

1. **Landing** — value for both sides, and what “vetted” actually means.
2. **Job seeker** — sign up, fill a profile (CV-shaped: summary, experience, skills), optional skills quiz, browse roles, see overlap, express interest once vetted.
3. **Vetting** — required: complete profile + self-attested work history. Optional: LinkedIn URL *format*, in-app quiz ≥ 70%. Vetted = both required + at least one optional (3/4). LinkedIn is not OAuth; employers are not called.
4. **Hiring manager** — sign up, post a role, view vetted leads ranked by interest then overlap, with why-fit from `classifySkillGaps()`.

Expressing interest **does not submit** an application to an employer ATS. Same human-in-the-loop rule as the rest of career-ops.

## Architecture

```
marketplace/
├── seeds/demo.json          # fictional seed (example: true)
├── src/lib/match.mjs        # imports ../../../jd-skill-gap.mjs
├── src/lib/vetting.mjs      # honest checklist
├── src/lib/store.mjs        # JSON document (file locally, Blob on Vercel)
├── src/app/                 # Next.js App Router pages
└── tests/                   # node:test, no framework
```

Stack matches `web/`: Next.js 16.4.6, React 19, Tailwind 4. Default bind is `127.0.0.1:3001`. On Vercel, persistence is private Blob, not that bind.

## Tests

```bash
npm test          # node --test tests/**/*.test.mjs
npx tsc --noEmit  # typecheck
npm run build     # production build
```

Root `test-all.mjs` does not run this suite (same isolation as `web/`). CI for this tree is `.github/workflows/marketplace-ci.yml` (informative).
