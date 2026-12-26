// What `npm run in-image` is told to do, and the container that does it. No Docker is asked for
// anything here: these are plain functions, and in-image.ts runs what they say.

/** Every container and network that `npm run in-image` makes has a name that starts with this. */
export const CI_PREFIX = 'hotdog-studio-ci-';

const SOCKET = '/var/run/docker.sock';
const USAGE =
  'Usage: npm run in-image -- [--docker] [--env NAME=value]… [--out <path>]… -- <command> [<argument>…]';

/** The image that docker/ci/Dockerfile starts from, and the Cypress version in its tag. */
export function baseImage(dockerfile: string): { image: string; version: string } {
  const [, image, version] =
    /^FROM (cypress\/included:(\d+\.\d+\.\d+))\s*$/m.exec(dockerfile) ?? [];
  if (image === undefined || version === undefined) {
    throw new Error('docker/ci/Dockerfile does not start FROM cypress/included:<a full version>');
  }
  return { image, version };
}

/** `hotdog-studio-ci:<the Cypress version>`. */
export function ciImage(dockerfile: string): string {
  return `hotdog-studio-ci:${baseImage(dockerfile).version}`;
}

export interface InImageArgs {
  readonly docker: boolean; // the host's socket, and a network for the candidate
  readonly outs: readonly string[]; // paths from the repository root, copied back at the end
  readonly env: readonly string[]; // NAME=value, set for the command
  readonly command: readonly string[];
}

/** The names a path goes through, split at either kind of slash, without the empty ones and `.`. */
function partsOf(path: string): string[] {
  return path.split(/[\\/]/).filter((part) => part !== '' && part !== '.');
}

/** True of an `--out` path under reports/, the one folder that holds nothing but what a run wrote. */
export function underReports(out: string): boolean {
  return partsOf(out)[0] === 'reports';
}

/** The `--out` paths that are brought back: all of them, and after an interruption those under reports/ alone. */
export function outsToBring(outs: readonly string[], interrupted: boolean): string[] {
  return interrupted ? outs.filter(underReports) : [...outs];
}

/**
 * Refuses a path that the copy back must not replace: one outside the repository, the repository
 * itself, or git's own folder, whatever the letter case, which Windows does not tell apart.
 */
function checkOut(out: string): string {
  const parts = partsOf(out);
  const absolute = /^([\\/]|[A-Za-z]:)/.test(out);
  if (absolute || parts.includes('..') || (parts[0]?.toLowerCase() ?? '.git') === '.git') {
    throw new Error(`--out takes a path inside the repository, not "${out}"`);
  }
  return out;
}

export function parseInImageArgs(argv: readonly string[]): InImageArgs {
  const end = argv.indexOf('--');
  const command = end === -1 ? [] : argv.slice(end + 1);
  if (command.length === 0) throw new Error(USAGE);
  const options = argv.slice(0, end);
  let docker = false;
  const outs: string[] = [];
  const env: string[] = [];
  for (let at = 0; at < options.length; at += 1) {
    const option = options[at];
    if (option === '--docker') {
      docker = true;
      continue;
    }
    if (option !== '--out' && option !== '--env') {
      throw new Error(`Unknown option "${option}"\n${USAGE}`);
    }
    at += 1;
    const value = options[at];
    if (value === undefined || value.startsWith('--')) throw new Error(USAGE);
    if (option === '--out') outs.push(checkOut(value));
    else if (/^[A-Za-z_]\w*=/.test(value)) env.push(value);
    else throw new Error(USAGE);
  }
  return { docker, outs, env, command };
}

/** The arguments of the `docker create` that makes the run's container. */
export function createArgs(
  input: InImageArgs & { image: string; name: string; network: string | undefined },
): string[] {
  const { docker, env, command, image, name, network } = input;
  // The candidate is started by the engine of the host, beside this container, on a network that
  // both are on.
  const engine =
    docker && network !== undefined
      ? [
          '--network',
          network,
          '--volume',
          `${SOCKET}:${SOCKET}`,
          '--env',
          `CANDIDATE_NETWORK=${network}`,
        ]
      : [];
  return [
    'create',
    '--name',
    name,
    // An init process reaps what the command leaves behind, and passes a signal on to it.
    '--init',
    ...engine,
    ...env.flatMap((setting) => ['--env', setting]),
    image,
    'bash',
    '-c',
    'npm ci --no-audit --no-fund && exec "$@"',
    'in-image',
    ...command,
  ];
}
