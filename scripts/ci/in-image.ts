// `npm run in-image -- [options] -- <command>`: runs a command in the CI image on a copy of this
// checkout, with the image's own node_modules, and brings back only what `--out` names. No folder
// of this machine is mounted: CI's own agent is a container, where a mount means the host's path.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  CI_PREFIX,
  ciImage,
  createArgs,
  outsToBring,
  parseInImageArgs,
  underReports,
  type InImageArgs,
} from './image';

const DOCKERFILE = 'docker/ci/Dockerfile';

function docker(...args: string[]): string {
  return execFileSync('docker', args, { encoding: 'utf8' }).trim();
}

/** Builds the image if this machine does not have it. Its only context is the Dockerfile's folder. */
function ensureImage(image: string): void {
  const have = spawnSync('docker', ['image', 'inspect', image], { stdio: 'ignore' });
  if (have.status === 0) return;
  console.error(`[in-image] building ${image}, which takes a few minutes the first time`);
  const built = spawnSync('docker', ['build', '--tag', image, dirname(DOCKERFILE)], {
    stdio: ['ignore', 2, 2],
  });
  if (built.status !== 0) throw new Error(`Could not build ${image}`);
}

/** The files of this checkout that git tracks or would track, sent into the container at /work. */
async function copyIn(id: string): Promise<void> {
  const listed = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  // A file that is deleted and not yet committed is still listed.
  const files = listed.split('\0').filter((file) => file !== '' && existsSync(file));
  await new Promise<void>((resolve, reject) => {
    const tar = spawn('tar', ['-c', '-f', '-', '--null', '-T', '-'], {
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    const cp = spawn('docker', ['cp', '-', `${id}:/work`], { stdio: [tar.stdout, 2, 2] });
    tar.once('error', reject);
    cp.once('error', reject);
    cp.once('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Could not copy the checkout into the container: exit code ${code}`));
    });
    tar.stdin.end(files.join('\0'));
  });
}

/**
 * `--out` removes what it names here before the container's copy arrives. What git does not ignore
 * went into the container with the copy, so the container's is this checkout's own as the command
 * left it. What git ignores never travelled, and only reports/ holds nothing but what a run wrote:
 * anywhere else it would be removed here and nothing put back. So outside reports/ a path is
 * refused if git ignores it, and if it holds anything that git ignores.
 */
function refuseWhatWouldBeLost(outs: readonly string[]): void {
  for (const out of outs) {
    if (underReports(out)) continue;
    const path = out
      .split(/[\\/]/)
      .filter((part) => part !== '' && part !== '.')
      .join('/');
    // As a file and as a folder: a pattern such as `dist/` takes a path that is not there yet only
    // when it is asked with the slash. Anything but "not ignored" from either is a refusal.
    const kept = [path, `${path}/`].every(
      (asked) =>
        spawnSync('git', ['check-ignore', '--quiet', asked], { stdio: 'ignore' }).status === 1,
    );
    if (!kept) {
      throw new Error(
        `--out replaces what it names, and git ignores "${out}", so no copy of it went into the container: only a path under reports/ may be replaced that way`,
      );
    }
    // The path itself is not ignored, and a folder of that kind may still hold what is.
    const held = spawnSync(
      'git',
      ['ls-files', '--others', '--ignored', '--exclude-standard', '--directory', '--', path],
      { encoding: 'utf8' },
    );
    if (held.status !== 0) {
      throw new Error(`--out could not be checked: git did not say what it ignores under "${out}"`);
    }
    if (held.stdout !== '') {
      const [first] = held.stdout.split('\n');
      throw new Error(
        `--out replaces what it names, and "${out}" holds ${first}, which git ignores, so no copy of that went into the container: name a narrower path`,
      );
    }
  }
}

/**
 * Replaces each of these `--out` paths here with the container's. One that the command did not make
 * is said, and is gone from here too: a report of an earlier run must not stand in for this one's.
 * After an interruption it is given the paths under reports/ alone: a command cut off half way may
 * have left any other half written, and that must not take the place of what the checkout holds.
 */
function copyOut(id: string, outs: readonly string[]): void {
  for (const out of outs) {
    rmSync(out, { recursive: true, force: true });
    mkdirSync(dirname(out), { recursive: true });
    const copied = spawnSync('docker', ['cp', `${id}:/work/${out}`, out], { stdio: 'ignore' });
    if (copied.status !== 0) console.error(`[in-image] the command left no ${out}`);
  }
}

/** How often what an interrupted command may have left on its way is looked for, a quarter of a second apart. */
const LATE_TRIES = 8;

/**
 * Removes, by id, what the command started on the run's own network, and then the network. Nothing
 * else on the machine is on that network, so everything found there is this run's.
 */
async function removeNetwork(name: string, interrupted: boolean): Promise<void> {
  // A command that was cut off may have left the engine making a container still.
  const tries = interrupted ? LATE_TRIES : 1;
  for (let attempt = 1; attempt <= tries; attempt += 1) {
    const left = docker('ps', '--all', '--quiet', '--no-trunc', '--filter', `network=${name}`);
    for (const container of left.split('\n').filter(Boolean)) {
      docker('rm', '--force', '--volumes', container);
    }
    if (attempt < tries) await sleep(250);
  }
  docker('network', 'rm', name);
}

async function run(args: InImageArgs): Promise<number> {
  refuseWhatWouldBeLost(args.outs);
  const image = ciImage(readFileSync(DOCKERFILE, 'utf8'));
  ensureImage(image);
  const name = `${CI_PREFIX}${randomBytes(4).toString('hex')}`;
  // A network of the run's own, where the harness inside starts the candidate and finds it by name.
  if (args.docker) docker('network', 'create', name);
  let id: string | undefined;
  let interrupted = false;
  try {
    id = docker(...createArgs({ ...args, image, name, network: args.docker ? name : undefined }));
    const container = id;
    // An interruption ends the container at once, and with it everything inside: nothing in there
    // is given time to tidy up, because what it may leave outside is removed below, by this script.
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
      process.on(signal, () => {
        interrupted = true;
        spawnSync('docker', ['kill', container], { stdio: 'ignore' });
      });
    }
    await copyIn(container);
    if (interrupted) return 1;
    const attached = spawn('docker', ['start', '--attach', container], { stdio: 'inherit' });
    await new Promise<void>((resolve, reject) => {
      attached.once('error', reject);
      attached.once('exit', () => resolve());
    });
    // The command line that was attached can go before the container has. Its code is the command's.
    const code = Number(docker('wait', container));
    const brought = outsToBring(args.outs, interrupted);
    for (const out of args.outs) {
      if (!brought.includes(out)) console.error(`[in-image] interrupted: ${out} is left as it was`);
    }
    copyOut(container, brought);
    return interrupted || !Number.isInteger(code) ? 1 : code;
  } finally {
    if (id !== undefined) docker('rm', '--force', '--volumes', id);
    if (args.docker) await removeNetwork(name, interrupted);
  }
}

try {
  process.exitCode = await run(parseInImageArgs(process.argv.slice(2)));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
