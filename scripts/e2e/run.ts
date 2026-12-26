// `npm run test:e2e` and `npm run e2e:open`. The one file under scripts/ that imports Cypress, so it
// belongs to the cypress/tsconfig.json program and the rest of this folder stays plain Node.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import cypress from 'cypress';
import { parseArgs, UsageError, type RunArgs } from './args';
import { settingsFromEnvironment } from './environment';
import { reportBelongsTo, withPassInClassNames } from './junit';
import { exitCode, summaryLine, toOutcome, type PassOutcome } from './outcome';
import type { Pass } from './passes';
import { clearEarlierReports } from './reports';
import { startPreview } from './server';
import { runSuite } from './suite';

const REPORTS_DIR = 'reports';
const JUNIT_DIR = join(REPORTS_DIR, 'junit');

function readArgs(): RunArgs {
  try {
    return parseArgs(process.argv.slice(2));
  } catch (error) {
    if (!(error instanceof UsageError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
}

function refuseSettingsFromEnvironment(): void {
  const names = settingsFromEnvironment(process.env);
  if (names.length === 0) return;
  console.error(
    `Unset ${names.join(', ')} first: Cypress lets the environment beat this suite's settings, and the suite only ever tests the fixture build, every spec of it, with no retries`,
  );
  process.exit(1);
}

function addPassToReports(pass: Pass): void {
  // A pass that did not start wrote nothing, perhaps not even the folder.
  if (!existsSync(JUNIT_DIR)) return;
  for (const fileName of readdirSync(JUNIT_DIR)) {
    if (!reportBelongsTo(fileName, pass.name)) continue;
    const file = join(JUNIT_DIR, fileName);
    writeFileSync(file, withPassInClassNames(readFileSync(file, 'utf8'), pass.name));
  }
}

async function runPass(pass: Pass, spec: string | undefined): Promise<PassOutcome> {
  const result = await cypress.run({
    browser: pass.browser,
    ...(spec === undefined ? {} : { spec }),
    config: {
      screenshotsFolder: `${REPORTS_DIR}/cypress/${pass.name}/screenshots`,
      e2e: { viewportWidth: pass.viewportWidth, viewportHeight: pass.viewportHeight },
    },
    reporter: 'junit',
    reporterOptions: {
      mochaFile: `${REPORTS_DIR}/junit/e2e-${pass.name}.[hash].xml`,
      jenkinsMode: true,
      includePending: true,
      rootSuiteTitle: `e2e ${pass.name}`,
      testsuitesTitle: `e2e ${pass.name}`,
    },
  });
  addPassToReports(pass);
  return toOutcome(pass, result, { wholeSuite: spec === undefined });
}

async function open(): Promise<void> {
  const server = await startPreview();
  try {
    await cypress.open({ testingType: 'e2e' });
  } finally {
    await server.stop();
  }
}

async function run({ passes, spec }: RunArgs): Promise<0 | 1> {
  const outcomes = await runSuite(passes, {
    startServer: startPreview,
    runPass: (pass) => runPass(pass, spec),
  });
  console.log('');
  for (const outcome of outcomes) {
    console.log(summaryLine(outcome));
    // Under its pass: the same test can fail in several, and the lines do not say which.
    for (const failure of outcome.failures) console.log(`  ${failure}`);
  }
  return exitCode(outcomes);
}

const args = readArgs();
clearEarlierReports(REPORTS_DIR);
refuseSettingsFromEnvironment();
try {
  if (args.open) {
    await open();
  } else {
    // Cypress can leave handles open, so end the process rather than wait for it to drain.
    process.exit(await run(args));
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
