// The candidate: one container of the candidate image, confined as deploy/docker-compose.yml
// confines the site.
import { setTimeout as sleep } from 'node:timers/promises';
import type { Target } from './target';

export const CONTAINER_PREFIX = 'hotdog-studio-candidate-';
export const LOCAL_PORT = 8088; // on 127.0.0.1 only (spec §9)
export const CONTAINER_PORT = 8080; // spec §10.2
export const BUILT_HOME_PAGE = 'dist/index.html';

/** The site under test, as a stage sees it. `url` has no slash on the end. A site that somebody else runs has no id. */
export interface Candidate {
  readonly url: string;
  readonly containerId: string | undefined;
}

export interface DockerResult {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

export interface CandidateDeps {
  docker(args: readonly string[]): Promise<DockerResult>; // the Docker command line; it never throws
  serves(url: string, file: string): Promise<boolean>;
  answers(url: string): Promise<boolean>;
  suffix(): string; // eight hex characters, new for each container
  readonly healthTimeoutMs: number;
  readonly pollMs: number;
}

/** What a message tells a person to run, which depends on the image that is started. */
export interface ImageCommands {
  readonly build: string; // the command that builds the image
  readonly rebuild: string; // what brings the image up to a newer dist/, as a message words it
}

type Started = Exclude<Target, { kind: 'url' }>;

const SERVICE = 'hotdog-studio';
/** The keys that say where the service runs. The candidate gets a name, a port or a network of its own. */
const PLACEMENT = ['image', 'container_name', 'restart', 'networks'];
/** The keys that hold a list, and the `docker create` flag that each entry is given with. */
const LIST_FLAGS = new Map([
  ['tmpfs', '--tmpfs'],
  ['cap_drop', '--cap-drop'],
  ['security_opt', '--security-opt'],
]);

/**
 * The `docker create` flags that confine a container as the compose file's service does. `running` is
 * the command that asks, for the message about a key that it cannot turn into a flag.
 */
export function confinement(compose: unknown, running: string): string[] {
  const file = compose as { services?: Record<string, Record<string, unknown> | undefined> } | null;
  const service = file?.services?.[SERVICE];
  if (!service) throw new Error(`The compose file has no service "${SERVICE}"`);
  return Object.entries(service).flatMap(([key, value]) => {
    if (PLACEMENT.includes(key)) return [];
    if (key === 'read_only') return value === true ? ['--read-only'] : [];
    const flag = LIST_FLAGS.get(key);
    // A key passed over in silence would be a confinement that the checks run without.
    if (flag === undefined) {
      throw new Error(
        `The compose file gives the service "${key}", and \`${running}\` does not know how to start a container with it`,
      );
    }
    // Compose also takes one value where it takes a list.
    return [value].flat().flatMap((entry) => [flag, String(entry)]);
  });
}

export function createArgs(input: {
  image: string;
  name: string;
  confinement: readonly string[];
  target: Started;
}): string[] {
  const { image, name, target } = input;
  const reached =
    target.kind === 'local'
      ? ['--publish', `127.0.0.1:${LOCAL_PORT}:${CONTAINER_PORT}`]
      : ['--network', target.network];
  // A missing image is a build that was not made, not something to fetch.
  return ['create', '--pull', 'never', '--name', name, ...input.confinement, ...reached, image];
}

export function candidateUrl(name: string, target: Started): string {
  return target.kind === 'local'
    ? `http://127.0.0.1:${LOCAL_PORT}`
    : `http://${name}:${CONTAINER_PORT}`;
}

const said = (result: DockerResult): string => result.stderr.trim() || result.stdout.trim();
const messageOf = (error: unknown): string => (error instanceof Error ? error.message : `${error}`);

/** A site that somebody else runs, once it is known to be the build in dist/. */
async function runningSite(url: string, deps: CandidateDeps): Promise<Candidate> {
  if (!(await deps.answers(url))) throw new Error(`Nothing answers on ${url}`);
  if (!(await deps.serves(`${url}/`, BUILT_HOME_PAGE))) {
    throw new Error(
      `What answers on ${url} is not the site in dist/. The checks compare that site with this build, so build the commit that it serves first. If dist/ is that build, something in front of the site changes its pages`,
    );
  }
  return { url, containerId: undefined };
}

/** How often a container that may still be on its way is removed by name, `pollMs` apart. */
const LATE_TRIES = 8;
/** How often a healthy candidate is asked for its home page before the run gives up. */
const ANSWER_TRIES = 5;
const INTERRUPTED = 'The run was interrupted before the candidate was healthy';

/** Removes one container, by its id or its name. Docker calls removing nothing a success. */
async function remove(container: string, deps: CandidateDeps): Promise<void> {
  const result = await deps.docker(['rm', '--force', '--volumes', container]);
  if (result.code !== 0) {
    throw new Error(`Could not remove the candidate ${container}: ${said(result)}`);
  }
}

/** Why `docker create` made no container, in this harness's words. */
function creationProblem(result: DockerResult, image: string, build: string): string {
  return /no such image/i.test(said(result))
    ? `There is no image ${image}. Run \`${build}\` first`
    : `Could not create the candidate: ${said(result)}`;
}

/** True of an answer from the engine itself, which has then made nothing. */
const engineRefused = (result: DockerResult): boolean =>
  /error response from daemon|no such image/i.test(said(result));

async function startContainer(id: string, deps: CandidateDeps): Promise<void> {
  const result = await deps.docker(['start', id]);
  if (result.code === 0) return;
  if (
    /port is already allocated|ports are not available|address already in use/i.test(said(result))
  ) {
    throw new Error(
      `Port ${LOCAL_PORT} is taken, so the candidate could not start. A run that was cut short leaves a container whose name starts with ${CONTAINER_PREFIX}: \`docker ps -a\` lists it. Docker said: ${said(result)}`,
    );
  }
  throw new Error(`Could not start the candidate: ${said(result)}`);
}

/** nginx logs to the error stream, which `docker logs` keeps apart, so both are wanted. */
async function logTail(id: string, deps: CandidateDeps): Promise<string> {
  const { stdout, stderr } = await deps.docker(['logs', '--tail', '20', id]);
  return [stdout.trim(), stderr.trim()].filter(Boolean).join('\n');
}

async function waitUntilHealthy(
  id: string,
  interrupted: AbortSignal,
  deps: CandidateDeps,
): Promise<void> {
  const format = '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{end}}';
  const deadline = Date.now() + deps.healthTimeoutMs;
  for (;;) {
    const result = await deps.docker(['inspect', '--format', format, id]);
    const state = result.code === 0 ? result.stdout.trim() : said(result);
    if (state === 'running healthy') return;
    if (!state.startsWith('running')) {
      throw new Error(
        `The candidate stopped before it was healthy (${state}). Its log ends:\n${await logTail(id, deps)}`,
      );
    }
    if (interrupted.aborted) {
      throw new Error(INTERRUPTED);
    }
    if (Date.now() >= deadline) {
      throw new Error(
        `The candidate was not healthy within ${deps.healthTimeoutMs / 1000} s (${state}). Its log ends:\n${await logTail(id, deps)}`,
      );
    }
    await sleep(deps.pollMs);
  }
}

/** A container can be healthy a moment before the port that reaches it answers. */
async function answersSoon(url: string, deps: CandidateDeps): Promise<boolean> {
  for (let attempt = 1; attempt <= ANSWER_TRIES; attempt += 1) {
    if (await deps.answers(url)) return true;
    if (attempt < ANSWER_TRIES) await sleep(deps.pollMs);
  }
  return false;
}

export async function startCandidate(
  input: {
    target: Target;
    image: string;
    commands: ImageCommands;
    confinement: readonly string[];
    interrupted: AbortSignal;
  },
  deps: CandidateDeps,
): Promise<{ candidate: Candidate; stop(): Promise<void> }> {
  const { target, image, commands, interrupted } = input;
  if (target.kind === 'url') {
    return { candidate: await runningSite(target.url, deps), stop: async () => {} };
  }

  const name = `${CONTAINER_PREFIX}${deps.suffix()}`;
  const args = createArgs({ image, name, confinement: input.confinement, target });
  let id: string | undefined;
  let removed = false;
  const stop = async () => {
    if (removed) return;
    removed = true;
    if (id !== undefined) return remove(id, deps);
    // No id: `docker create` did not finish, and the engine may be making the container still. It
    // has the name this run gave it. An interruption ends the command and not the engine's work, so
    // the name is then asked for again and again until the container would have come.
    const tries = interrupted.aborted ? LATE_TRIES : 1;
    let failure: Error | undefined;
    for (let attempt = 1; attempt <= tries; attempt += 1) {
      failure = undefined;
      try {
        await remove(name, deps);
      } catch (error) {
        // The next try may do what this one could not. Only the last one's failure counts.
        failure = error instanceof Error ? error : new Error(messageOf(error));
      }
      if (attempt < tries) await sleep(deps.pollMs);
    }
    if (failure !== undefined) throw failure;
  };

  const url = candidateUrl(name, target);
  try {
    const made = await deps.docker(args);
    if (made.code !== 0) {
      // An engine that answers no has made nothing, so there is nothing to remove.
      removed = engineRefused(made);
      throw new Error(creationProblem(made, image, commands.build));
    }
    id = made.stdout.trim();
    await startContainer(id, deps);
    await waitUntilHealthy(id, interrupted, deps);
    if (!(await answersSoon(url, deps))) {
      const where =
        target.kind === 'network'
          ? `With CANDIDATE_NETWORK, the checks must run in a container that is on the network "${target.network}" too`
          : `The port is published on this machine alone, so a run inside a container cannot reach it: set CANDIDATE_NETWORK there`;
      throw new Error(
        `The candidate is healthy, and nothing answered on ${url} in ${ANSWER_TRIES} tries. ${where}`,
      );
    }
    if (!(await deps.serves(`${url}/`, BUILT_HOME_PAGE))) {
      throw new Error(
        `What answers on ${url} is not the site in dist/. Build the image again with ${commands.rebuild}: it was made from another build`,
      );
    }
  } catch (error) {
    // A Docker command that the interruption ended fails in its own words. The interruption is why.
    const why = interrupted.aborted ? new Error(INTERRUPTED, { cause: error }) : error;
    // Both are wanted if the removal fails too: why the candidate failed, and that it is still there.
    await stop().catch((removal: unknown) => {
      throw new Error(`${messageOf(why)}\n${messageOf(removal)}`, { cause: error });
    });
    throw why;
  }
  return { candidate: { url, containerId: id }, stop };
}
