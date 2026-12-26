// `npm run in-image -- [options] -- <command>`: runs a command in the CI image on a copy of this
// checkout, with the image's own node_modules, and brings back only what `--out` names. No folder
// of this machine is mounted: CI's own agent is a container, where a mount means the host's path.
import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { CI_PREFIX, ciImage, createArgs, parseInImageArgs, type InImageArgs } from './image';
import { bringBack, refuseWhatWouldBeLost, type Copied } from './outs';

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

/** How a program ended: its exit code, or the name of the signal that ended it. */
function ending(program: ChildProcess): Promise<number | string | null> {
  return new Promise((resolve, reject) => {
    program.once('error', reject);
    program.once('exit', (code, signal) => resolve(code ?? signal));
  });
}

/** The files of this checkout that git tracks or would track, sent into the container at /work. */
async function copyIn(id: string): Promise<void> {
  const listed = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  // A file that is deleted and not yet committed is still listed.
  const files = listed.split('\0').filter((file) => file !== '' && existsSync(file));
  const tar = spawn('tar', ['-c', '-f', '-', '--null', '-T', '-'], {
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const cp = spawn('docker', ['cp', '-', `${id}:/work`], { stdio: [tar.stdout, 2, 2] });
  // This process holds the pipe between the two as well. Left open after `docker cp` has gone, it
  // would keep tar waiting to write into it for ever.
  cp.once('exit', () => tar.stdout.destroy());
  // A tar that goes before it has read the list says why by how it ends.
  tar.stdin.on('error', () => {});
  const both = Promise.all([ending(tar), ending(cp)]);
  tar.stdin.end(files.join('\0'));
  // Both: a tar that could not read a file leaves an archive that lists cleanly, and short.
  const [packed, sent] = await both;
  if (packed !== 0 || sent !== 0) {
    throw new Error(
      `Could not copy the checkout into the container: tar ended with ${packed}, docker cp with ${sent}`,
    );
  }
}

/** `docker cp` of one path out of the container. A signal is heard while it runs. */
function copyFrom(id: string, out: string, into: string): Promise<Copied> {
  return new Promise((resolve, reject) => {
    const cp = spawn('docker', ['cp', `${id}:/work/${out}`, into], {
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    let stderr = '';
    cp.stderr.setEncoding('utf8').on('data', (text: string) => (stderr += text));
    cp.once('error', reject);
    // `close` and not `exit`: all that it had to say has been read by then.
    cp.once('close', (code) => resolve({ code: code ?? 1, stderr }));
  });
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
    const brought = await bringBack(args.outs, {
      interrupted: () => interrupted,
      // True of a code that is not a number as well.
      failed: code !== 0,
      copy: (out, into) => copyFrom(container, out, into),
      say: (line) => console.error(line),
    });
    if (interrupted || !Number.isInteger(code)) return 1;
    // A command that passed, and whose result could not be brought back, has not passed.
    return !brought && code === 0 ? 1 : code;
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
