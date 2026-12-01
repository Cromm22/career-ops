/**
 * marketplace/ is a sibling of web/: tracked, but outside the updater.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pass, fail, ROOT } from './helpers.mjs';

console.log('\nmarketplace isolation contract');

const coverage = readFileSync(join(ROOT, 'validate-system-paths-coverage.mjs'), 'utf8');
if (coverage.includes("'marketplace/'") && coverage.includes("'web/'")) {
  pass('validate-system-paths-coverage.mjs EXCLUDE_PREFIXES includes marketplace/');
} else {
  fail('marketplace/ must be in EXCLUDE_PREFIXES so the updater does not treat it as a coverage gap or ship it as CLI core');
}

const matchSrc = readFileSync(join(ROOT, 'marketplace/src/lib/match.mjs'), 'utf8');
if (matchSrc.includes('jd-skill-gap.mjs') && matchSrc.includes('extractJdSkills') && matchSrc.includes('classifySkillGaps')) {
  pass('marketplace matching imports career-ops jd-skill-gap.mjs');
} else {
  fail('marketplace/src/lib/match.mjs must reuse jd-skill-gap.mjs rather than reimplement skill classification');
}

const gitignore = readFileSync(join(ROOT, '.gitignore'), 'utf8');
if (gitignore.includes('marketplace/.data/') && gitignore.includes('!marketplace/package-lock.json')) {
  pass('runtime store is gitignored; marketplace lockfile is tracked');
} else {
  fail('gitignore must ignore marketplace/.data/ and allowlist marketplace/package-lock.json');
}
