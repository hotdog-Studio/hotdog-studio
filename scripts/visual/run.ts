// `npm run test:visual` and `npm run test:visual:update` (spec §8.4). The pictures are only ever
// taken in the CI image: outside it, this enters the image and runs itself there. It belongs to the
// cypress/tsconfig.json program.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import cypress from 'cypress';
import { settingsFromEnvironment } from '../e2e/environment';
import { startPreview } from '../e2e/server';
import { BASELINES, baselineFiles, describeBaselines, MADE_IN, unusedBaselines } from './baselines';
import type { Comparison } from './compare';

const REPORT = 'reports/visual';
const JUNIT = 'reports/junit/visual.xml';
const RESULTS = `${REPORT}/results.json`;

/** Runs this script again inside the image, on a copy, and brings back the reports and the baselines. */
function enterImage(update: boolean): Promise<number> {
  console.log('The visual gate runs in the CI image: copying this checkout into it.');
  const outs = [REPORT, JUNIT, ...(update ? [BASELINES] : [])].flatMap((out) => ['--out', out]);
  const script = update ? 'test:visual:update' : 'test:visual';
  const entered = spawn(
    process.execPath,
    [
      'node_modules/tsx/dist/cli.mjs',
      'scripts/ci/in-image.ts',
      ...outs,
      '--',
      'bash',
      '-c',
      `npm run build:fixtures && npm run ${script}`,
    ],
    { stdio: 'inherit' },
  );
  // That command hears an interruption itself, and removes what it made. This process only has to
  // outlast it, so that whoever waits for this one has waited for that.
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => {});
  return new Promise((resolve, reject) => {
    entered.once('error', reject);
    entered.once('exit', (code) => resolve(code ?? 1));
  });
}

async function takePictures(image: string, update: boolean): Promise<number> {
  const refused = settingsFromEnvironment(process.env);
  if (refused.length > 0) {
    throw new Error(
      `Unset ${refused.join(', ')} first: the environment would beat this gate's settings`,
    );
  }
  rmSync(REPORT, { recursive: true, force: true });
  rmSync(JUNIT, { force: true });
  if (update) {
    // Every baseline is made again, so one that no test takes any more is gone.
    for (const file of baselineFiles(BASELINES)) rmSync(join(BASELINES, file));
    rmSync(MADE_IN, { force: true });
    process.env['VISUAL_UPDATE'] = '1';
  } else {
    // Never taken from outside: with it, each picture would replace its baseline and pass.
    delete process.env['VISUAL_UPDATE'];
  }

  const server = await startPreview();
  let result: Awaited<ReturnType<typeof cypress.run>>;
  try {
    result = await cypress.run({
      browser: 'chrome',
      configFile: 'cypress.visual.config.ts',
      reporter: 'junit',
      reporterOptions: {
        mochaFile: JUNIT,
        jenkinsMode: true,
        includePending: true,
        rootSuiteTitle: 'visual',
        testsuitesTitle: 'visual',
      },
    });
  } finally {
    await server.stop();
  }
  if ('status' in result && result.status === 'failed') {
    throw new Error(`Cypress did not start: ${result.message}`);
  }
  const run = result as CypressCommandLine.CypressRunResult;
  const compared = existsSync(RESULTS)
    ? (JSON.parse(readFileSync(RESULTS, 'utf8')) as Comparison[])
    : [];
  const problems: string[] = [];
  if (run.totalFailed > 0) problems.push(`${run.totalFailed} failed`);
  if (run.totalSkipped > 0) problems.push(`${run.totalSkipped} skipped after a failed hook`);
  if (run.totalPending > 0) problems.push(`${run.totalPending} pending`);
  if (compared.length === 0) problems.push('compared no picture');
  const unused = unusedBaselines(
    BASELINES,
    compared.map(({ name }) => name),
  );
  if (unused.length > 0) problems.push(`no test looks at ${unused.join(', ')}`);

  if (update && problems.length === 0) {
    const madeIn = describeBaselines(BASELINES, image, `${run.browserName} ${run.browserVersion}`);
    writeFileSync(MADE_IN, `${JSON.stringify(madeIn, null, 2)}\n`);
    console.log(`Made ${compared.length} baselines in ${image}.`);
  }
  const different = compared.filter(({ problem }) => problem !== undefined).length;
  console.log(`visual        ${compared.length} pictures, ${different} different`);
  if (problems.length > 0) console.error(`visual: ${problems.join('; ')}`);
  return problems.length === 0 ? 0 : 1;
}

async function run(): Promise<number> {
  const options = process.argv.slice(2);
  const update = options.includes('--update');
  if (options.some((option) => option !== '--update')) {
    throw new Error('Usage: npm run test:visual, or npm run test:visual:update');
  }
  const image = process.env['HOTDOG_CI_IMAGE'];
  if (!image) return enterImage(update);
  if (!existsSync('dist-fixtures/index.html'))
    throw new Error('Run `npm run build:fixtures` first');
  return takePictures(image, update);
}

try {
  // Cypress can leave handles open, so end the process rather than wait for it to drain.
  process.exit(await run());
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
