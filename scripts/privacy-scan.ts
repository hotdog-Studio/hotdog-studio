// The privacy scan of `npm run test:prod` (spec §8.6): no picture of the build carries EXIF, XMP or
// IPTC metadata.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { privacyProblems, scanFolder } from './privacy/scan';

const BUILD = 'dist';
const REPORT = 'reports/privacy.json';

async function run(): Promise<number> {
  const report = await scanFolder(BUILD);
  mkdirSync(dirname(REPORT), { recursive: true });
  writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);

  const problems = privacyProblems(report);
  for (const problem of problems) console.error(`privacy: ${problem}`);
  console.log(
    `${'privacy'.padEnd(14)}${report.filesScanned} files scanned, ${report.withMetadata.length} with metadata`,
  );
  return problems.length === 0 ? 0 : 1;
}

try {
  process.exitCode = await run();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
