// What an `npm run in-image` run takes away when it has ended. A removal that fails is said and does
// not keep the others from being tried.

/** What the run made, as far as it got. */
export interface Made {
  readonly container: string | undefined; // the id
  readonly network: string | undefined; // the name of the run's own network
  readonly interrupted: boolean;
}

export interface CleanUpDeps {
  docker(...args: string[]): string; // the Docker command line; it throws when the command fails
  say(line: string): void;
  pause(): Promise<void>; // between two looks at the network
}

/** How often what an interrupted command may have left on its way is looked for. */
const LATE_TRIES = 8;

/**
 * Removes, by id, the run's container and what the command started on the run's own network, and
 * then the network. Nothing else on the machine is on that network, so everything found there is
 * this run's. True if no removal failed.
 */
async function cleanUp({ container, network, interrupted }: Made, deps: CleanUpDeps) {
  let clean = true;
  const attempt = (...args: string[]): string => {
    try {
      return deps.docker(...args);
    } catch (error) {
      clean = false;
      const why = error instanceof Error ? error.message.trim() : String(error);
      deps.say(`[in-image] could not clean up: ${why}`);
      return '';
    }
  };
  if (container !== undefined) attempt('rm', '--force', '--volumes', container);
  if (network === undefined) return clean;
  // A command that was cut off may have left the engine making a container still.
  const tries = interrupted ? LATE_TRIES : 1;
  for (let look = 1; look <= tries; look += 1) {
    const left = attempt('ps', '--all', '--quiet', '--no-trunc', '--filter', `network=${network}`);
    for (const id of left.split('\n').filter(Boolean)) attempt('rm', '--force', '--volumes', id);
    if (look < tries) await deps.pause();
  }
  attempt('network', 'rm', network);
  return clean;
}

/**
 * Runs `work` and cleans up after it, however it ends. Gives the exit code that `work` gave, or 1 if
 * something could not be removed. `made` is asked once `work` has ended.
 */
export async function withCleanUp(
  work: () => Promise<number>,
  made: () => Made,
  deps: CleanUpDeps,
): Promise<number> {
  let code: number;
  let clean: boolean;
  try {
    code = await work();
  } finally {
    clean = await cleanUp(made(), deps);
  }
  return clean ? code : 1;
}
