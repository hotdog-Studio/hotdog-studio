// `npm run test:prod`: the candidate, started as the site is deployed, with every stage run against
// it and removed afterwards.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { parse } from 'yaml';
import { answers, serves } from '../e2e/server';
import { candidateImage } from '../image/tag';
import {
  BUILT_HOME_PAGE,
  confinement,
  startCandidate,
  type CandidateDeps,
  type DockerResult,
} from './candidate';
import { stagesFor } from './stages';
import { exitCode, runStages, summaryLine } from './suite';
import { readTarget } from './target';

const COMPOSE_FILE = 'deploy/docker-compose.yml';
/** How long one Docker command is given to answer. */
const DOCKER_TIMEOUT_MS = 120_000;

function docker(args: readonly string[]): Promise<DockerResult> {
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

async function run(): Promise<0 | 1> {
  const options = process.argv.slice(2);
  if (options.some((option) => option !== '--allow-placeholders')) {
    throw new Error(
      'Usage: npm run test:prod [-- --allow-placeholders]. TARGET_URL or CANDIDATE_NETWORK, in the environment, says what it tests',
    );
  }
  const allowPlaceholders = options.includes('--allow-placeholders');
  if (!existsSync(BUILT_HOME_PAGE)) {
    throw new Error(
      'dist/ has no site in it. Run `npm run build` first, then `npm run image:candidate`',
    );
  }
  const input = {
    target: readTarget(process.env),
    image: candidateImage(process.env),
    confinement: confinement(parse(readFileSync(COMPOSE_FILE, 'utf8'))),
  };

  // The first interrupt lets the run remove its candidate. A second one ends the process. SIGHUP is
  // what a closed terminal sends, and a CI server that drops its connection.
  const interrupted = new AbortController();
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
    process.once(signal, () => interrupted.abort());
  }

  const result = await runStages(
    stagesFor({ allowPlaceholders }),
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
  return exitCode(result);
}

try {
  process.exitCode = await run();
} catch (error) {
  // The message says what to change. A stack would only bury it.
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
