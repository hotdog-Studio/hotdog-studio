// `npm run check:placeholders` (spec §6.6): the real build holds nothing that was left for the owner.
// What it only notes, such as a site with no CV, it says and passes.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import site from '../../src/site.config';
import { pageFiles } from '../prod/routes';
import {
  missingFiles,
  placeholderCount,
  placeholderNotes,
  placeholderProblems,
  placeholdersIn,
  type PlaceholderReport,
} from './placeholder-rules';

const BUILD = 'dist';
const REPORT = 'reports/placeholders.json';

function run(): number {
  const pages = pageFiles(BUILD);
  const report: PlaceholderReport = {
    pagesRead: pages.length,
    findings: pages.flatMap((page) =>
      placeholdersIn(page, readFileSync(`${BUILD}/${page}`, 'utf8')),
    ),
    missingFiles: missingFiles(BUILD, site),
    noCv: site.cv === undefined,
  };
  mkdirSync(dirname(REPORT), { recursive: true });
  writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);

  const problems = placeholderProblems(report);
  for (const problem of problems) console.error(`placeholders: ${problem}`);
  for (const note of placeholderNotes(report)) console.log(`placeholders: note: ${note}`);
  console.log(
    `${'placeholders'.padEnd(14)}${report.pagesRead} pages read, ${placeholderCount(report)} placeholders`,
  );
  return problems.length === 0 ? 0 : 1;
}

try {
  process.exitCode = run();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
