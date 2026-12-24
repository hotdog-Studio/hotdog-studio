// What a pass's Cypress result means for the run.
import type { Pass } from './passes';

/** The parts of Cypress's Module API result that the runner reads. The real result fits it. */
export interface RunResult {
  readonly totalPassed: number;
  readonly totalFailed: number;
  readonly totalPending: number;
  readonly totalSkipped: number;
  readonly totalDuration: number;
  readonly config: { readonly viewportWidth: number; readonly viewportHeight: number };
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
  /** Why this pass fails the run, or undefined when it is green. */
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

function problemWith(pass: Pass, result: RunResult): string | undefined {
  const { viewportWidth, viewportHeight } = result.config;
  if (result.totalFailed > 0) return `${result.totalFailed} failed`;
  // A viewport that Cypress ignored would leave the phone pass a second desktop pass, all green.
  if (viewportWidth !== pass.viewportWidth || viewportHeight !== pass.viewportHeight) {
    return `ran at ${viewportWidth}×${viewportHeight}, not ${pass.viewportWidth}×${pass.viewportHeight}`;
  }
  if (result.totalSkipped > 0) return `${result.totalSkipped} skipped after a failed hook`;
  if (result.totalPassed + result.totalFailed === 0) return 'ran no tests';
  return undefined;
}

export function toOutcome(pass: Pass, result: RunResult | StartFailure): PassOutcome {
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
  return {
    pass: pass.name,
    passed: result.totalPassed,
    failed: result.totalFailed,
    pending: result.totalPending,
    seconds: result.totalDuration / 1000,
    failures: failureLines(result),
    problem: problemWith(pass, result),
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
