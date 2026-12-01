# Vettd

**Vettd** gives job seekers a guided path to real roles that actually fit. Upload your resume, tell us what you want, and see every role scored against your actual experience, not a guessed match. The app lives in `marketplace/` in this repository.

It is **not** the local-first dashboard in `web/`. That app is a view over one person's `cv.md` and tracker. This app is a small multi-user product with its own JSON store. It does not ship through `update-system.mjs`.

> Status: local MVP, deployable as a Vercel preview. Auth is cookie sessions + scrypt, not production-hardened. Example people and roles are labeled **Example data**. The serverless filesystem does not persist writes — production/preview data lives in Vercel Blob.

## What the repo already did

career-ops is a local AI job-search agent: scan public ATS boards, evaluate a posting (Blocks A–F, 1–5), tailor a CV, track applications. Scoring and skill extraction live in the core (`jd-skill-gap.mjs`, `skill-extract.mjs`). The existing `web/` UI orchestrates those files for a single user on loopback.

Vettd reuses the **zero-LLM skill classifier** for overlap scores. It does **not** run a full A–F evaluation. The UI says so next to every number.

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
| `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` or `VETTD_LLM_KEY` | optional | If set, resume drafts may be rephrased by that API. Without one, drafts are a deterministic reorder of the uploaded CV. Optional: `VETTD_LLM_MODEL`, `VETTD_LLM_BASE_URL` (OpenAI-compatible). |

Optional local-only: `CAREER_OPS_MARKETPLACE_DATA` (directory for `store.json`). Ignored on Vercel once Blob is connected.

### Blob store

1. Vercel dashboard → Storage → Create Blob store, **private** access.
2. Connect it to this project (Preview + Production).
3. Redeploy. The first request seeds the labeled example seeker into the Blob object `marketplace-store.json`.

Without Blob, a Vercel deploy will fail at runtime with a clear error rather than pretending `/tmp` is a database.

### Git

Connect `Cromm22/career-ops` (or your fork). Preview deploys track the PR branch. After the Git link exists, pushes to this branch create previews automatically.

### Example account (fictional)

| Side | Email | Password | Notes |
|------|-------|----------|--------|
| Job seeker | `jordan@example.com` | `example-seeker` | Completed onboarding + example CV text |

Do not reuse a real password. Hashes live in `marketplace/.data/store.json` locally, or in the private Blob object on Vercel.

## Flows

1. **Landing** — seeker-only pitch.
2. **Sign up / sign in** — cookie session.
3. **Onboarding** — one question per step: upload resume (PDF/DOCX/TXT, text extracted server-side) → LinkedIn URL → locations and remote/hybrid/onsite → total comp floor (USD) → target levels → companies/industries to prioritize → companies/industries to avoid → preferred company size.
4. **Results** — every listed role scored against the uploaded CV via `classifySkillGaps()`. Preferences filter or reorder when the role actually has that data (avoid list, advertised comp, level, location, size). Prioritized companies/industries get a rank boost. The number shown is skill-overlap, not a guessed match %.
5. **Tailor** — pick top-scoring roles; get a markdown draft that only reorders/rephrases/emphasizes the uploaded CV. No invented experience. Without an LLM key, this is a deterministic reorder and the UI says so.

Vettd **does not submit** an application to an employer ATS.

## Architecture

```
marketplace/
├── seeds/demo.json          # fictional seed (example: true)
├── src/lib/match.mjs        # imports ../../../jd-skill-gap.mjs
├── src/lib/rank.mjs         # overlap score + preference filters
├── src/lib/extract-resume.mjs
├── src/lib/tailor.mjs       # deterministic reorder; optional LLM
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
