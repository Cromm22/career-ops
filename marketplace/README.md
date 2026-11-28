# career-ops marketplace (experimental MVP)

A **two-sided career marketplace** built on this repository: job seekers find and express interest in roles; hiring managers post openings and see **vetted** candidate leads, with an inspectable reason each one fits.

It is **not** the local-first dashboard in `web/`. That app is a view over one person's `cv.md` and tracker. This app is a small multi-user product with its own JSON store. It does not ship through `update-system.mjs`.

> Status: local MVP. Auth is cookie sessions + scrypt, not production-hardened. Example people and companies are labeled **Example data**.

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

To point the JSON store at a throwaway directory:

```bash
CAREER_OPS_MARKETPLACE_DATA=/tmp/marketplace-data npm start
```

Reset demo data:

```bash
npm run reset-data
```

### Example accounts (fictional)

| Side | Email | Password | Notes |
|------|-------|----------|--------|
| Job seeker (vetted) | `jordan@example.com` | `example-seeker` | Complete example profile + passing quiz |
| Job seeker (vetted) | `sam@example.com` | `example-seeker` | Designer example |
| Job seeker (not vetted) | `riley@example.com` | `example-seeker` | Incomplete on purpose — hidden from leads |
| Hiring manager | `hiring@example.com` | `example-hiring` | Northwind Labs example roles |
| Hiring manager | `harbor@example.com` | `example-hiring` | Harbor Health example roles |

Do not reuse a real password. Hashes live in `marketplace/.data/store.json` on this machine.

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
├── src/lib/store.mjs        # JSON file store
├── src/app/                 # Next.js App Router pages
└── tests/                   # node:test, no framework
```

Stack matches `web/`: Next.js 16, React 19, Tailwind 4. Default bind is `127.0.0.1:3001`.

## Tests

```bash
npm test          # node --test tests/**/*.test.mjs
npx tsc --noEmit  # typecheck
npm run build     # production build
```

Root `test-all.mjs` does not run this suite (same isolation as `web/`). CI for this tree is `.github/workflows/marketplace-ci.yml` (informative).
