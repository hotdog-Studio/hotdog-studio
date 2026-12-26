// One program, started so that it and everything it started can be ended together.
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

/** How long a program that was asked to go is given before it is killed. */
const GRACE_MS = 5000;
/** How long what a program left behind is given to be gone, once killed. */
const GONE_MS = 2000;
const WINDOWS = process.platform === 'win32';

export interface Ending {
  readonly code: number | null;
  readonly signal: NodeJS.Signals | null;
}

/** What went wrong with a program that has gone, or undefined. */
export function problemOf({ code, signal }: Ending): string | undefined {
  if (signal !== null) return `was ended by ${signal}`;
  return code === 0 ? undefined : `exited with code ${code}`;
}

/**
 * From the lines of `ps -A -o pid=,ppid=`: `pid` and everything below it by parent and child,
 * parents first.
 */
export function descendants(pid: number, listing: string): number[] {
  const children = new Map<number, number[]>();
  for (const line of listing.split('\n')) {
    const [child, parent] = line.trim().split(/\s+/).map(Number);
    if (child === undefined || parent === undefined) continue;
    if (!Number.isInteger(child) || !Number.isInteger(parent)) continue;
    children.set(parent, [...(children.get(parent) ?? []), child]);
  }
  const tree = [pid];
  for (let at = 0; at < tree.length; at += 1) tree.push(...(children.get(tree[at] ?? -1) ?? []));
  return tree;
}

/** True if the signal reached something. A negative `pid` is a whole group. */
function signalTo(pid: number, signal: 'SIGTERM' | 'SIGKILL'): boolean {
  try {
    return process.kill(pid, signal);
  } catch {
    return false;
  }
}

/**
 * The program's group, and each process below the program by parent and child. The second, because
 * a child can leave the group: Lighthouse starts Chrome in a session of its own. Listed while the
 * program is still there: once it has gone, nothing leads to what it started.
 */
function everythingUnder(pid: number): number[] {
  const listed = spawnSync('ps', ['-A', '-o', 'pid=,ppid='], { encoding: 'utf8' });
  // With no `ps`, the group alone.
  return [-pid, ...descendants(pid, listed.stdout ?? '')];
}

/** True while a process of the group that `pid` leads is still there. */
function groupLives(pid: number): boolean {
  try {
    return process.kill(-pid, 0);
  } catch {
    return false;
  }
}

/** Kills what is left of `targets`, and waits until none of it is there. */
async function clear(targets: readonly number[]): Promise<void> {
  const deadline = Date.now() + GONE_MS;
  // Killing a process that has gone reaches nothing, and that is the answer wanted.
  while (targets.filter((pid) => signalTo(pid, 'SIGKILL')).length > 0 && Date.now() < deadline) {
    await sleep(20);
  }
}

/**
 * Runs a program to its end. When `interrupted` aborts, the program and everything it started are
 * ended, and the promise still resolves only once they have gone.
 *
 * `patienceMs` is for a program that removes what it made when it is interrupted, as the harness
 * removes its candidate. Such a program is asked first, once, as a terminal asks, and it and what
 * it started are ended only if they are still there when that long has passed.
 */
export function runProgram(
  command: string,
  args: readonly string[],
  options: {
    env: NodeJS.ProcessEnv;
    interrupted: AbortSignal;
    graceMs?: number;
    patienceMs?: number;
  },
): Promise<Ending> {
  const { env, interrupted, graceMs = GRACE_MS, patienceMs } = options;
  return new Promise((resolve, reject) => {
    const program = spawn(command, [...args], {
      env,
      stdio: ['ignore', 'inherit', 'inherit'],
      // A group of its own, where there are groups: one signal to it ends the program and what it
      // started, and a Ctrl-C in the terminal reaches this process alone, which ends the group once.
      detached: !WINDOWS,
    });
    let killer: NodeJS.Timeout | undefined;
    let patience: NodeJS.Timeout | undefined;
    // While a program that was asked is being waited for: when the waiting ends.
    let patienceEnds: number | undefined;
    // What is to be gone before the promise resolves. The group, until an interruption lists more.
    let targets: number[] = program.pid === undefined || WINDOWS ? [] : [-program.pid];
    const end = (): void => {
      patienceEnds = undefined;
      const { pid } = program;
      if (pid === undefined) return;
      if (WINDOWS) {
        // No signal reaches a whole tree on Windows. taskkill finds the tree by parent and child, so
        // it has to be asked while the program itself is still there, and it can only kill.
        spawnSync('taskkill', ['/pid', String(pid), '/t', '/f'], {
          stdio: 'ignore',
          windowsHide: true,
        });
        return;
      }
      targets = everythingUnder(pid);
      for (const target of targets) signalTo(target, 'SIGTERM');
      killer = setTimeout(() => {
        for (const target of targets) signalTo(target, 'SIGKILL');
      }, graceMs);
    };
    const ask = (): void => {
      if (patienceMs === undefined) return end();
      // One signal to the group and no more: a program that tidies up takes a second one for its
      // end. On Windows there is nothing to send, and a Ctrl-C in the console has reached the
      // program already.
      if (!WINDOWS && program.pid !== undefined) signalTo(-program.pid, 'SIGTERM');
      patienceEnds = Date.now() + patienceMs;
      patience = setTimeout(end, patienceMs);
    };
    // What the program left in its group may be the very thing that was asked: npm goes the moment
    // a signal comes, and the script it ran goes on removing what it made. That has what is left
    // of the patience. Then, and at once where nobody was asked, whatever is left is killed.
    const settle = async (): Promise<void> => {
      const { pid } = program;
      while (
        !WINDOWS &&
        pid !== undefined &&
        patienceEnds !== undefined &&
        Date.now() < patienceEnds &&
        groupLives(pid)
      ) {
        await sleep(20);
      }
      clearTimeout(patience);
      clearTimeout(killer);
      await clear(targets);
    };
    program.once('error', (error) => {
      interrupted.removeEventListener('abort', ask);
      reject(error);
    });
    program.once('spawn', () => {
      if (interrupted.aborted) ask();
      else interrupted.addEventListener('abort', ask, { once: true });
    });
    program.once('exit', (code, signal) => {
      interrupted.removeEventListener('abort', ask);
      void settle().then(() => resolve({ code, signal }));
    });
  });
}
