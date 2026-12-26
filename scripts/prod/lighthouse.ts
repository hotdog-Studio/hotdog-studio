// The Lighthouse gate of `npm run test:prod` (spec §8.7): Lighthouse CI against the candidate, held
// to the budgets in lighthouse-config.ts.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { forwardTo, isLoopback } from './forward';
import { builtPages, lighthouseConfig, measuredPages, type Measured } from './lighthouse-config';
import { lighthouseEnv } from './lighthouse-env';

const LHCI = 'node_modules/@lhci/cli/src/cli.js';
const REPORTS = 'reports/lighthouse';
const CONFIG = `${REPORTS}/config.json`;
/** Lighthouse CI keeps its working files here, whatever it is told. */
const WORKING = '.lighthouseci';

/** Runs Lighthouse CI on the pages at `origin` and gives its exit code. */
async function measure(origin: string, pages: readonly Measured[]): Promise<number> {
  // Held to the configuration written here and to nothing that the environment says.
  const { env, leftOut } = lighthouseEnv(process.env);
  if (leftOut.length > 0) {
    console.error(`lighthouse: left out of the environment: ${leftOut.join(', ')}`);
  }
  rmSync(WORKING, { recursive: true, force: true });
  mkdirSync(REPORTS, { recursive: true });
  // Written out, so that the reports say what they were held to.
  const config = lighthouseConfig(origin, pages);
  writeFileSync(CONFIG, `${JSON.stringify(config, null, 2)}\n`);
  const lhci = spawn(process.execPath, [LHCI, 'autorun', `--config=${CONFIG}`], {
    env,
    stdio: 'inherit',
  });
  const code = await new Promise<number>((resolve, reject) => {
    lhci.once('error', reject);
    lhci.once('exit', (exit) => resolve(exit ?? 1));
  });
  // What each assertion found, kept with the reports: the quality summary reads it there.
  const results = `${WORKING}/assertion-results.json`;
  if (existsSync(results)) copyFileSync(results, `${REPORTS}/assertions.json`);
  return code;
}

async function run(): Promise<number> {
  const candidate = process.env['CANDIDATE_URL'];
  if (!candidate) throw new Error('CANDIDATE_URL is not set: `npm run test:prod` starts this gate');
  const target = new URL(candidate);
  // Worked out before anything is opened: a build that is refused ends the gate with its reason.
  const pages = measuredPages(builtPages('dist'));
  // Lighthouse marks a page down for plain HTTP unless the page is on the machine itself. The
  // candidate has no HTTPS: the proxy in front of the deployed site adds it. By its name on a Docker
  // network the candidate is not the machine itself, so there it is measured through a local port.
  const forward =
    target.protocol === 'http:' && !isLoopback(target) ? await forwardTo(target) : undefined;
  // Closed however this ends: a port that is still listening would keep the gate running for ever.
  try {
    return await measure(forward?.url ?? target.origin, pages);
  } finally {
    forward?.close();
  }
}

try {
  process.exitCode = await run();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
