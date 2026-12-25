// The stages of `npm run test:prod`, and how one runs a program against the candidate.
import { spawn } from 'node:child_process';
import type { Candidate } from './candidate';
import type { Stage } from './suite';

/** The environment a stage's own process reads the candidate from. */
export function candidateEnv(candidate: Candidate): {
  CANDIDATE_URL: string;
  CANDIDATE_CONTAINER: string;
} {
  return { CANDIDATE_URL: candidate.url, CANDIDATE_CONTAINER: candidate.containerId ?? '' };
}

/**
 * Runs one of the repository's own Node programs against the candidate. When `interrupted` aborts,
 * the program is ended and the promise rejects at once, before the program has gone. Only the
 * program itself is ended, not anything it started.
 */
export function runNode(
  script: string,
  args: readonly string[],
  candidate: Candidate,
  interrupted: AbortSignal,
): Promise<string | undefined> {
  return new Promise((resolve, reject) => {
    // Node itself, with no shell or npm in between: on Windows, a kill ends only the process that
    // was started, and a wrapper would leave the program running.
    const program = spawn(process.execPath, [script, ...args], {
      env: { ...process.env, ...candidateEnv(candidate) },
      stdio: 'inherit',
      signal: interrupted,
    });
    program.on('error', reject);
    program.once('exit', (code) => resolve(code === 0 ? undefined : `exited with code ${code}`));
  });
}

/** The container checks. The gates of roadmap step 6 are added here. */
export const STAGES: readonly Stage[] = [
  {
    name: 'container',
    reports: ['reports/junit/container.xml'],
    run: (candidate, interrupted) =>
      runNode(
        'node_modules/vitest/vitest.mjs',
        ['run', '--config', 'vitest.container.config.ts'],
        candidate,
        interrupted,
      ),
  },
];
