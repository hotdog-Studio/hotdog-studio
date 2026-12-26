// Every stage runs against the one candidate, which is removed however the stages end.
import type { Candidate } from './candidate';

/** One gate that runs against the candidate. */
export interface Stage {
  readonly name: string;
  readonly reports: readonly string[]; // what it writes under reports/, removed before a run
  /** Resolves to what went wrong, or to undefined. When `interrupted` aborts, the stage stops what it started. */
  run(candidate: Candidate, interrupted: AbortSignal): Promise<string | undefined>;
}

export interface StageOutcome {
  readonly stage: string;
  readonly seconds: number;
  readonly problem: string | undefined;
}

export interface SuiteDeps {
  start(): Promise<{ candidate: Candidate; stop(): Promise<void> }>;
  clearReports(paths: readonly string[]): void;
}

export interface SuiteResult {
  readonly outcomes: readonly StageOutcome[];
  /** Why the candidate is still there, when it could not be removed. */
  readonly leftBehind: string | undefined;
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : `${error}`);

async function runStage(
  stage: Stage,
  candidate: Candidate,
  interrupted: AbortSignal,
): Promise<StageOutcome> {
  if (interrupted.aborted) {
    return { stage: stage.name, seconds: 0, problem: 'did not run: the run was interrupted' };
  }
  const started = performance.now();
  let problem: string | undefined;
  try {
    problem = await stage.run(candidate, interrupted);
  } catch (error) {
    problem = `did not run: ${messageOf(error)}`;
  }
  // Whatever the stage says of its own end, the interruption is why it did not pass.
  if (interrupted.aborted && problem !== undefined) problem = 'cut short: the run was interrupted';
  return { stage: stage.name, seconds: (performance.now() - started) / 1000, problem };
}

export async function runStages(
  stages: readonly Stage[],
  deps: SuiteDeps,
  interrupted: AbortSignal,
): Promise<SuiteResult> {
  // Before the candidate starts: a run that stops there must not leave an earlier run's reports.
  deps.clearReports(stages.flatMap((stage) => stage.reports));
  const { candidate, stop } = await deps.start();
  const outcomes: StageOutcome[] = [];
  // runStage never throws, so the candidate is always reached for removal.
  for (const stage of stages) outcomes.push(await runStage(stage, candidate, interrupted));
  // A candidate that will not go must not cost the run its summary.
  let leftBehind: string | undefined;
  try {
    await stop();
  } catch (error) {
    leftBehind = messageOf(error);
  }
  return { outcomes, leftBehind };
}

export function summaryLine({ stage, seconds, problem }: StageOutcome): string {
  const result = problem === undefined ? 'passed' : 'FAILED';
  const line = `${stage.padEnd(12)}  ${result} (${seconds.toFixed(1)} s)`;
  return problem === undefined ? line : `${line}: ${problem}`;
}

export function exitCode({ outcomes, leftBehind }: SuiteResult): 0 | 1 {
  // A run of nothing is not a pass.
  const passed = outcomes.length > 0 && outcomes.every(({ problem }) => problem === undefined);
  return passed && leftBehind === undefined ? 0 : 1;
}
