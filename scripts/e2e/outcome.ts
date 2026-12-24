// What a pass's Cypress result means for the run.
import type { Pass } from './passes';
import { SITE_URL } from './server';

/** The parts of Cypress's Module API result that the runner reads. The real result fits it. */
export interface RunResult {
  readonly totalPassed: number;
  readonly totalFailed: number;
  readonly totalPending: number;
  readonly totalSkipped: number;
  readonly totalDuration: number;
  readonly config: {
    readonly baseUrl: string | null;
    /** A number, or an object with `runMode` and `openMode`. */
    readonly retries: unknown;
    readonly viewportWidth: number;
    readonly viewportHeight: number;
  };
  readonly runs: readonly {
    readonly spec: { readonly relative: string };
    readonly tests: readonly {
      readonly title: readonly string[];
      readonly state: string;
      readonly displayError: string | null;
    }[];
  }[];
}

/** What Cypress returns when a run could not start. */
export interface StartFailure {
  readonly status: 'failed';
  readonly message: string;
}

export interface PassOutcome {
  readonly pass: string;
  readonly passed: number;
  readonly failed: number;
  readonly pending: number;
  readonly seconds: number;
  /** One line per failed test: its spec, its full title and the first line of its error. */
  readonly failures: readonly string[];
  /** Everything that makes this pass fail the run, or undefined when it is green. */
  readonly problem: string | undefined;
}

function failureLines(result: RunResult): string[] {
  return result.runs.flatMap((run) => {
    const spec = run.spec.relative.replaceAll('\\', '/');
    return run.tests
      .filter((test) => test.state === 'failed')
      .map((test) => {
        const [error] = (test.displayError ?? 'no error message').split('\n', 1);
        return `${[spec, ...test.title].join(' › ')}: ${error}`;
      });
  });
}

const RETRIES_OFF: readonly unknown[] = [0, false, null, undefined];

function retriesAreOn(retries: unknown): boolean {
  const inRunMode =
    typeof retries === 'object' && retries !== null
      ? (retries as { runMode?: unknown }).runMode
      : retries;
  return !RETRIES_OFF.includes(inRunMode);
}

// First how the pass ran, which decides what its results are worth, then what its tests did.
function problemsWith(pass: Pass, result: RunResult, wholeSuite: boolean): string[] {
  const { baseUrl, retries, viewportWidth, viewportHeight } = result.config;
  const problems: string[] = [];
  // Read back from the result, because the environment beats what the runner passes to Cypress.
  if (baseUrl !== SITE_URL) {
    problems.push(`ran against ${baseUrl ?? 'no base URL'}, not the fixture build at ${SITE_URL}`);
  }
  // A viewport that Cypress ignored would leave the phone pass a second desktop pass, all green.
  if (viewportWidth !== pass.viewportWidth || viewportHeight !== pass.viewportHeight) {
    problems.push(
      `ran at ${viewportWidth}×${viewportHeight}, not ${pass.viewportWidth}×${pass.viewportHeight}`,
    );
  }
  if (retriesAreOn(retries)) {
    problems.push(`ran with retries set to ${JSON.stringify(retries)}, not 0`);
  }
  if (result.totalFailed > 0) problems.push(`${result.totalFailed} failed`);
  if (result.totalSkipped > 0) problems.push(`${result.totalSkipped} skipped after a failed hook`);
  // A test that dropped out of a browser leaves nothing else behind: the pass would be green.
  if (wholeSuite && result.totalPending !== pass.pending) {
    problems.push(`${result.totalPending} pending, not ${pass.pending}`);
  }
  if (result.totalPassed + result.totalFailed === 0) problems.push('ran no tests');
  return problems;
}

export function toOutcome(
  pass: Pass,
  result: RunResult | StartFailure,
  ran: { wholeSuite: boolean } = { wholeSuite: false },
): PassOutcome {
  if ('status' in result) {
    return {
      pass: pass.name,
      passed: 0,
      failed: 0,
      pending: 0,
      seconds: 0,
      failures: [],
      problem: `did not start: ${result.message}`,
    };
  }
  const problems = problemsWith(pass, result, ran.wholeSuite);
  return {
    pass: pass.name,
    passed: result.totalPassed,
    failed: result.totalFailed,
    pending: result.totalPending,
    seconds: result.totalDuration / 1000,
    failures: failureLines(result),
    problem: problems.length === 0 ? undefined : problems.join('; '),
  };
}

export function summaryLine(outcome: PassOutcome): string {
  const { pass, passed, failed, pending, seconds, problem } = outcome;
  const counts = `${passed} passed, ${failed} failed, ${pending} pending`;
  const line = `${pass.padEnd(12)}  ${counts} (${seconds.toFixed(1)} s)`;
  return problem === undefined ? line : `${line}  FAILED: ${problem}`;
}

export function exitCode(outcomes: readonly PassOutcome[]): 0 | 1 {
  const green = outcomes.length > 0 && outcomes.every((outcome) => outcome.problem === undefined);
  return green ? 0 : 1;
}
