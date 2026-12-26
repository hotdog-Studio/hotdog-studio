// What the harness commands share: the image, started as the site is deployed, with the stages of
// the command run against it, and removed afterwards.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { parse } from 'yaml';
import { answers, serves } from '../e2e/server';
import {
  BUILT_HOME_PAGE,
  confinement,
  startCandidate,
  type CandidateDeps,
  type DockerResult,
  type ImageCommands,
} from './candidate';
import { exitCode, runStages, summaryLine, type Stage } from './suite';
import { readTarget } from './target';

const COMPOSE_FILE = 'deploy/docker-compose.yml';
/** How long one Docker command is given to answer. */
const DOCKER_TIMEOUT_MS = 120_000;

export function docker(args: readonly string[]): Promise<DockerResult> {
  return new Promise((resolve) => {
    const options = { encoding: 'utf8', timeout: DOCKER_TIMEOUT_MS } as const;
    execFile('docker', [...args], options, (error, stdout, stderr) => {
      if (!error) return resolve({ code: 0, stdout, stderr });
      // Set on a command that was ended here, for taking too long to answer.
      if (error.killed) {
        const late = `Docker did not answer \`docker ${args[0]}\` within ${DOCKER_TIMEOUT_MS / 1000} s`;
        return resolve({ code: 1, stdout, stderr: late });
      }
      // With no `docker` command there is no exit code and nothing printed, only the error.
      const code = typeof error.code === 'number' ? error.code : 1;
      resolve({ code, stdout, stderr: stderr || error.message });
    });
  });
}

const deps: CandidateDeps = {
  docker,
  serves,
  answers,
  suffix: () => randomBytes(4).toString('hex'),
  healthTimeoutMs: 60_000,
  pollMs: 250,
};

/** True if the one option a harness command takes was given. Anything else is refused with `usage`. */
export function allowsPlaceholders(options: readonly string[], usage: string): boolean {
  if (options.some((option) => option !== '--allow-placeholders')) throw new Error(usage);
  return options.includes('--allow-placeholders');
}

/**
 * Starts `image`, or takes the site that the environment names, and runs `stages` against it. An
 * interruption can come after the last stage has passed, so `interrupted` is handed back as well.
 */
export async function runHarness({
  running,
  image,
  commands,
  stages,
}: {
  running: string; // the command that was typed
  image: string;
  commands: ImageCommands;
  stages: readonly Stage[];
}): Promise<{ code: 0 | 1; interrupted: AbortSignal }> {
  if (!existsSync(BUILT_HOME_PAGE)) {
    throw new Error(
      `dist/ has no site in it. Run \`npm run build\` first, then ${commands.rebuild}`,
    );
  }
  const input = {
    target: readTarget(process.env),
    image,
    commands,
    confinement: confinement(parse(readFileSync(COMPOSE_FILE, 'utf8')), running),
  };

  // The first interrupt lets the run remove its candidate. A second one ends the process. SIGHUP is
  // what a closed terminal sends, and a CI server that drops its connection.
  const interrupted = new AbortController();
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
    process.once(signal, () => interrupted.abort());
  }

  const result = await runStages(
    stages,
    {
      start: () => startCandidate({ ...input, interrupted: interrupted.signal }, deps),
      clearReports: (paths) => {
        for (const path of paths) rmSync(path, { recursive: true, force: true });
      },
    },
    interrupted.signal,
  );
  console.log('');
  for (const outcome of result.outcomes) console.log(summaryLine(outcome));
  if (result.leftBehind !== undefined) console.error(result.leftBehind);
  return { code: exitCode(result), interrupted: interrupted.signal };
}
