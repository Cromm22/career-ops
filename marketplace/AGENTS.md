# Working in `marketplace/`

This app is a **two-sided marketplace MVP**, not a second career-ops engine and not the local dashboard in `web/`.

## Isolation

- The tree is in `EXCLUDE_PREFIXES` (`web/` and `marketplace/`). `update-system.mjs apply` does not ship it.
- Do not write career-ops User Layer files (`cv.md`, `data/applications.md`, `reports/`) from these routes.
- Runtime data is `marketplace/.data/` locally (gitignored), or a private Vercel Blob object when `BLOB_READ_WRITE_TOKEN` / `BLOB_STORE_ID` is set. Seeds are fictional and must stay labeled `example: true`.

## Reuse the core; do not fork scoring

Matching must call `jd-skill-gap.mjs` / `skill-extract.mjs`. Do not reimplement skill extraction. The number shown to users is skill-overlap, not a `modes/oferta.md` A–F evaluation — say so in the UI.

## Honesty

- No fabricated employers, metrics, or “verified by LinkedIn” claims.
- Vetting is a checklist (completeness, self-attested work history, URL format, in-app quiz). Spell out what was not verified.
- Never auto-submit an application to an employer.

## Tests

Logic lives in `src/lib/*.mjs` and is covered by `tests/*.test.mjs` (`npm test` in this directory). Keep tests out of `src/`.
