// One of the browser gates of `npm run test:prod`, run in Chrome against the candidate:
// `tsx scripts/prod/browser.ts a11y`, or `smoke`. It belongs to the cypress/tsconfig.json program.
import cypress from 'cypress';
import { settingsFromEnvironment } from '../e2e/environment';

/**
 * The parts of the content policy that Cypress is told to leave in place. Left to itself Cypress
 * takes the whole header away. `frame-ancestors` is not on the list and cannot be: Cypress shows the
 * page in a frame of its own.
 */
const KEPT: Cypress.experimentalCspAllowedDirectives[] = [
  'default-src',
  'script-src',
  'script-src-elem',
  'form-action',
  'child-src',
  'frame-src',
];

const GATES: Record<string, Cypress.ConfigOptions> = {
  // axe has to be put into the page, which the policy would refuse: Cypress's own handling stays.
  a11y: {},
  smoke: { experimentalCspAllowList: KEPT },
};

async function run(): Promise<0 | 1> {
  const [gate, ...rest] = process.argv.slice(2);
  const settings = gate === undefined ? undefined : GATES[gate];
  if (gate === undefined || settings === undefined || rest.length > 0) {
    throw new Error(`Usage: tsx scripts/prod/browser.ts <${Object.keys(GATES).join('|')}>`);
  }
  const baseUrl = process.env['CANDIDATE_URL'];
  if (!baseUrl) throw new Error('CANDIDATE_URL is not set: `npm run test:prod` starts this gate');
  const refused = settingsFromEnvironment(process.env);
  if (refused.length > 0) {
    throw new Error(
      `Unset ${refused.join(', ')} first: the environment would beat this gate's settings`,
    );
  }

  const result = await cypress.run({
    browser: 'chrome',
    configFile: 'cypress.candidate.config.ts',
    spec: `cypress/candidate/${gate}.cy.ts`,
    config: {
      ...settings,
      screenshotsFolder: `reports/${gate}/screenshots`,
      e2e: { baseUrl },
    },
    reporter: 'junit',
    reporterOptions: {
      mochaFile: `reports/junit/${gate}.xml`,
      jenkinsMode: true,
      includePending: true,
      rootSuiteTitle: gate,
      testsuitesTitle: gate,
    },
  });
  if ('status' in result && result.status === 'failed') {
    throw new Error(`Cypress did not start: ${result.message}`);
  }
  const { totalPassed, totalFailed, totalPending, totalSkipped, config } =
    result as CypressCommandLine.CypressRunResult;
  const problems: string[] = [];
  if (config.baseUrl !== baseUrl) problems.push(`ran against ${config.baseUrl}, not ${baseUrl}`);
  if (totalFailed > 0) problems.push(`${totalFailed} failed`);
  if (totalSkipped > 0) problems.push(`${totalSkipped} skipped after a failed hook`);
  if (totalPending > 0) problems.push(`${totalPending} pending`);
  if (totalPassed + totalFailed === 0) problems.push('ran no tests');
  if (problems.length > 0) console.error(`${gate}: ${problems.join('; ')}`);
  return problems.length === 0 ? 0 : 1;
}

try {
  // Cypress can leave handles open, so end the process rather than wait for it to drain.
  process.exit(await run());
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
