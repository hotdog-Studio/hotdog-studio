// The link gate of `npm run test:prod` (spec §8.6): linkinator over the candidate, every page and
// every link. The site's own absolute addresses are followed on the candidate, because the gate
// checks the build in front of it and not the site that is live (design §6.4).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { LinkChecker } from 'linkinator';
import { parseHTML } from 'linkedom';
import site from '../../src/site.config';
import { missingFiles } from '../quality/placeholder-rules';
import { linkLine, linkProblems, linkReport, type CheckedLink } from './link-report';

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

  const result = await new LinkChecker().check({
    path: candidate,
    recurse: true,
    // Pages that nothing links to are still in the sitemap.
    sitemap: [`${candidate}/sitemap-index.xml`],
    concurrency: 10,
    timeout: 30_000,
    retry: true,
    retryErrors: true,
    retryErrorsCount: 2,
    linksToSkip: SKIPPED,
    urlRewriteExpressions: [{ pattern: new RegExp(`^${own}(?=[/?#]|$)`), replacement: candidate }],
  });
  const links: CheckedLink[] = result.links.map(({ url, status, state, parent }) => {
    return { url, status, state, parent };
  });
  const report = linkReport(links, {
    candidate,
    missing: missingFiles(BUILD, site),
    allowPlaceholders: options.includes('--allow-placeholders'),
  });
  mkdirSync(dirname(REPORT), { recursive: true });
  writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);

  const problems = linkProblems(report);
  for (const problem of problems) console.error(`links: ${problem}`);
  for (const { url, from } of report.placeholders) {
    console.error(
      `links: PLACEHOLDER, not checked as a link: ${url} (linked from ${from.join(', ')})`,
    );
  }
  console.log(linkLine(report));
  return problems.length === 0 ? 0 : 1;
}

try {
  process.exitCode = await run();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
