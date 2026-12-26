// The stages of `npm run test:prod` and `npm run test:release`, and how one runs a program against
// the candidate.
import { inCheckout } from '../checkout';
import type { Candidate } from './candidate';
import { problemOf, runProgram } from './program';
import type { Stage } from './suite';

/** The environment a stage's own process reads the candidate from. */
export function candidateEnv(candidate: Candidate): {
  CANDIDATE_URL: string;
  CANDIDATE_CONTAINER: string;
} {
  return { CANDIDATE_URL: candidate.url, CANDIDATE_CONTAINER: candidate.containerId ?? '' };
}

/**
 * Runs one of the repository's own Node programs against the candidate, and says what went wrong.
 * When `interrupted` aborts, the program and everything it started are ended, and the promise
 * resolves only once they have gone. The script is named as the disk spells it, because Node on
 * Windows loads Vitest twice when it is handed the script under another spelling of the drive
 * letter.
 */
export async function runNode(
  script: string,
  args: readonly string[],
  candidate: Candidate,
  interrupted: AbortSignal,
): Promise<string | undefined> {
  // Node itself, with no shell or npm in between.
  const ending = await runProgram(process.execPath, [inCheckout(script), ...args], {
    env: { ...process.env, ...candidateEnv(candidate) },
    interrupted,
  });
  return problemOf(ending);
}

/** A stage as data: one of the repository's own Node programs, and what it writes. */
export interface StageProgram {
  readonly name: string;
  readonly reports: readonly string[];
  readonly script: string;
  readonly args: readonly string[];
}

// Node runs tsx's own file, so that a stage in TypeScript has no shell and no npm in between.
const TSX = 'node_modules/tsx/dist/cli.mjs';

/** The stages in the order they run. The gates of roadmap step 6 are added here. */
export function stagePrograms(options: { allowPlaceholders: boolean }): StageProgram[] {
  const flag = options.allowPlaceholders ? ['--allow-placeholders'] : [];
  return [
    {
      name: 'container',
      reports: ['reports/junit/container.xml'],
      script: 'node_modules/vitest/vitest.mjs',
      args: ['run', '--config', 'vitest.container.config.ts'],
    },
    {
      name: 'a11y',
      reports: ['reports/junit/a11y.xml', 'reports/a11y'],
      script: TSX,
      args: ['scripts/prod/browser.ts', 'a11y'],
    },
    {
      name: 'smoke',
      reports: ['reports/junit/smoke.xml', 'reports/smoke'],
      script: TSX,
      args: ['scripts/prod/browser.ts', 'smoke'],
    },
    {
      name: 'links',
      reports: ['reports/links.json'],
      script: TSX,
      args: ['scripts/prod/links.ts', ...flag],
    },
    {
      name: 'privacy',
      reports: ['reports/privacy.json'],
      script: TSX,
      args: ['scripts/privacy-scan.ts'],
    },
    {
      name: 'lighthouse',
      reports: ['reports/lighthouse'],
      script: TSX,
      args: ['scripts/prod/lighthouse.ts'],
    },
  ];
}

const stageOf = ({ name, reports, script, args }: StageProgram): Stage => ({
  name,
  reports,
  run: (candidate, interrupted) => runNode(script, args, candidate, interrupted),
});

export function stagesFor(options: { allowPlaceholders: boolean }): Stage[] {
  return stagePrograms(options).map(stageOf);
}

/** The one stage of `npm run test:release`. It is no gate: the summary it asks for is written already. */
export const RELEASE_STAGE: StageProgram = {
  name: 'release',
  reports: ['reports/junit/release.xml'],
  script: 'node_modules/vitest/vitest.mjs',
  args: ['run', '--config', 'vitest.release.config.ts'],
};

export function releaseStages(): Stage[] {
  return [stageOf(RELEASE_STAGE)];
}
