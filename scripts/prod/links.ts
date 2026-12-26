// The link gate of `npm run test:prod` (spec §8.6): linkinator over the candidate, every page and
// every link. The site's own absolute addresses are followed on the candidate, because the gate
// checks the build in front of it and not the site that is live (design §6.4). An address that asks
// it to wait is waited for within the bounds of link-waits.ts, so the gate always ends.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseHTML } from 'linkedom';
import site from '../../src/site.config';
import { missingFiles } from '../quality/placeholder-rules';
import { BoundedChecker } from './link-checker';
import { linkLine, linkProblems, linkReport, turnedAwayLines } from './link-report';
import { LIMIT, MORE_TRIES, STAGE_LIMIT_S } from './link-waits';

const BUILD = 'dist';
const REPORT = 'reports/links.json';
/** Never asked for: LinkedIn answers every program with 999, whatever the page (spec §8.6). */
const SKIPPED = ['^https://www\\.linkedin\\.com/'];

/** The address the site is built for, which its home page gives as its own. */
function siteOrigin(): string {
  const { document } = parseHTML(readFileSync(`${BUILD}/index.html`, 'utf8'));
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
  if (!canonical)
    throw new Error(`${BUILD}/index.html has no canonical link to take the site's address from`);
  return new URL(canonical).origin;
}

async function run(): Promise<number> {
  const options = process.argv.slice(2);
  if (options.some((option) => option !== '--allow-placeholders')) {
    throw new Error('Usage: tsx scripts/prod/links.ts [--allow-placeholders]');
  }
  const candidate = process.env['CANDIDATE_URL'];
  if (!candidate) throw new Error('CANDIDATE_URL is not set: `npm run test:prod` starts this gate');
  const own = siteOrigin().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const checker = new BoundedChecker((line) => console.log(`links: ${line}`));
  const checked = checker.check({
    path: candidate,
    recurse: true,
    // Pages that nothing links to are still in the sitemap.
    sitemap: [`${candidate}/sitemap-index.xml`],
    concurrency: 10,
    timeout: 30_000,
    retry: true,
    retryErrors: true,
    retryErrorsCount: MORE_TRIES,
    linksToSkip: SKIPPED,
    urlRewriteExpressions: [{ pattern: new RegExp(`^${own}(?=[/?#]|$)`), replacement: candidate }],
  });
  const timeIsUp = await Promise.race([
    checked.then(() => false),
    checker.stopped.then(() => false),
    sleep((STAGE_LIMIT_S - process.uptime()) * 1000, true),
  ]);
  const report = linkReport(checker.found({ timeIsUp }), {
    candidate,
    missing: missingFiles(BUILD, site),
    allowPlaceholders: options.includes('--allow-placeholders'),
  });
  mkdirSync(dirname(REPORT), { recursive: true });
  writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);

  const problems = linkProblems(report);
  if (timeIsUp) problems.push(`stopped when its ${LIMIT} were up, before every link was checked`);
  for (const problem of problems) console.error(`links: ${problem}`);
  for (const line of turnedAwayLines(report)) console.error(`links: ${line}`);
  for (const { url, from } of report.placeholders) {
    console.error(
      `links: PLACEHOLDER, not checked as a link: ${url} (linked from ${from.join(', ')})`,
    );
  }
  console.log(linkLine(report));
  return problems.length === 0 ? 0 : 1;
}

let code = 1;
try {
  code = await run();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
}
// Ended here, because linkinator's queue may still hold a timer for an address that was given up on.
// On Windows a line written to a pipe can still be on its way, so the last of them is waited for.
process.stdout.write('', () => process.stderr.write('', () => process.exit(code)));
