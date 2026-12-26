// What `--out` may replace, and how the container's copy takes its place. The rules: nothing in the
// checkout is removed until what replaces it is known to have arrived, a path is whole afterwards,
// and the path that is removed is the path that was asked of the container. Apart from in-image.ts,
// which starts Docker as soon as it is loaded, so that a test can call these.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  cpSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  renameSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { partsOf, underReports } from './image';

/** True if something of this name is there, a link that leads nowhere included. */
function isThere(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    // The second: the path goes through a file, so there is nothing at the end of it.
    if (code === 'ENOENT' || code === 'ENOTDIR') return false;
    throw error;
  }
}

/**
 * Throws unless as much of `out` as is there is spelt as the disk has it. Windows answers to a name
 * in any letter case and to its short form, so it would remove what the container, which does
 * neither, cannot give back. A link answers for something elsewhere, and fails the same way.
 */
function refuseAnotherSpelling(out: string, root: string): void {
  const parts = partsOf(out);
  for (let length = parts.length; length > 0; length -= 1) {
    const typed = parts.slice(0, length).join('/');
    const path = join(root, typed);
    let real: string;
    try {
      if (!isThere(path)) continue;
      real = relative(realpathSync.native(root), realpathSync.native(path)).split(sep).join('/');
    } catch {
      throw new Error(`--out could not be checked: "${out}" could not be read`);
    }
    if (real !== typed) {
      throw new Error(
        `--out removes what it names, so it takes a path spelt as the disk has it: "${out}" is "${real}" there`,
      );
    }
    return;
  }
}

/**
 * Throws unless every `--out` path may be replaced with the container's. `root` is the checkout.
 *
 * What git does not ignore went into the container with the copy, so the container's is this
 * checkout's own as the command left it. What git ignores never travelled, and only reports/ holds
 * nothing but what a run wrote: anywhere else it would be removed here and nothing put back. So
 * outside reports/ a path is refused if git ignores it, and if it holds anything that git ignores.
 */
export function refuseWhatWouldBeLost(outs: readonly string[], root = process.cwd()): void {
  for (const out of outs) {
    // Before reports/ is let through: what is removed there is named by the same spelling.
    refuseAnotherSpelling(out, root);
    if (underReports(out)) continue;
    const path = partsOf(out).join('/');
    // As a file and as a folder: a pattern such as `dist/` takes a path that is not there yet only
    // when it is asked with the slash. Anything but "not ignored" from either is a refusal.
    const kept = [path, `${path}/`].every(
      (asked) =>
        spawnSync('git', ['check-ignore', '--quiet', asked], { cwd: root, stdio: 'ignore' })
          .status === 1,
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
      { cwd: root, encoding: 'utf8' },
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

/** How one `docker cp` out of the container ended. */
export interface Copied {
  readonly code: number;
  readonly stderr: string;
}

/**
 * What the engine says of a path that the container has not got, and nothing else: other words for a
 * missing file can come from a failure on this side. Any other failure keeps the checkout's path, so
 * a wording that is not known here costs nothing.
 */
const NOT_THERE = /could not find the file/i;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** A replacement that ended with what the checkout had still moved aside. */
class LeftAside extends Error {
  constructor(
    readonly aside: string,
    /** True if the new one is in place, and only the old one is left over. */
    readonly replaced: boolean,
    cause: unknown,
  ) {
    super(messageOf(cause));
  }
}

/**
 * Puts what arrived where `target` is, so that `target` is whole afterwards: the new one, or the one
 * it had. The old one is moved aside first, and removed only once the new one is in place.
 */
function putInPlace(arrival: string, target: string): void {
  const aside = isThere(target)
    ? `${target}.replaced-${randomBytes(4).toString('hex')}`
    : undefined;
  // If this throws, nothing has changed.
  if (aside !== undefined) renameSync(target, aside);
  try {
    mkdirSync(dirname(target), { recursive: true });
    cpSync(arrival, target, { recursive: true, verbatimSymlinks: true });
  } catch (error) {
    try {
      // Whatever part of the new one came.
      rmSync(target, { recursive: true, force: true });
      if (aside !== undefined) renameSync(aside, target);
    } catch {
      if (aside !== undefined) throw new LeftAside(aside, false, error);
    }
    throw error;
  }
  if (aside === undefined) return;
  try {
    rmSync(aside, { recursive: true, force: true });
  } catch (error) {
    throw new LeftAside(aside, true, error);
  }
}

/** What to say of a `putInPlace` of `out` that threw. */
function notPutInPlace(out: string, error: unknown): string {
  if (!(error instanceof LeftAside)) {
    return `[in-image] could not bring back ${out}, which is left as it was: ${messageOf(error)}`;
  }
  if (error.replaced) {
    return `[in-image] ${out} was brought back, and the copy it replaced could not be removed: it is at ${error.aside}`;
  }
  return `[in-image] could not bring back ${out}: ${error.message}. What was there is at ${error.aside}`;
}

/**
 * Brings each `--out` path back from the container. Resolves to false if one could not be brought
 * back, which fails the run.
 *
 * Each arrives in a folder of its own, and only then takes the place of the checkout's, which is
 * left as it was if that cannot be done. A path that the container has not got is removed here too,
 * and said: a report of an earlier run must not
 * stand in for this one's. After an interruption, and after a command that failed, only what is
 * under reports/ is brought back: a command cut off half way, or one that failed, may have left any
 * other path half written, or emptied.
 */
export async function bringBack(
  outs: readonly string[],
  options: {
    root?: string; // the checkout; the current folder if left out
    temporary?: string; // where arrivals wait; the system's temporary folder if left out
    interrupted: () => boolean;
    failed: boolean; // the command's exit code was not 0, or was not a number
    copy: (out: string, into: string) => Promise<Copied>; // `docker cp <id>:/work/<out> <into>`
    say: (line: string) => void;
  },
): Promise<boolean> {
  const { root = process.cwd(), temporary = tmpdir(), interrupted, failed, copy, say } = options;
  let all = true;
  for (const out of outs) {
    const leftAlone = (): boolean => {
      if (underReports(out)) return false;
      // The interruption is asked about first: a command that was cut off has failed as well.
      const why = interrupted() ? 'interrupted' : failed ? 'the command failed' : undefined;
      if (why === undefined) return false;
      say(`[in-image] ${why}: ${out} is left as it was`);
      return true;
    };
    if (leftAlone()) continue;
    const folder = mkdtempSync(join(temporary, 'hotdog-studio-in-image-'));
    try {
      const arrival = join(folder, 'arrival');
      const { code, stderr } = await copy(out, arrival);
      const arrived = code === 0;
      if (!arrived && !NOT_THERE.test(stderr)) {
        all = false;
        const lines = stderr.split('\n').map((line) => line.trim());
        const why = lines.filter((line) => line !== '').at(-1) ?? `docker cp ended with ${code}`;
        say(`[in-image] could not bring back ${out}, which is left as it was: ${why}`);
      } else if (!leftAlone()) {
        // Asked again, because an interruption may have come during the copy. What follows runs
        // inside this process from start to end, so no signal can stop it half way.
        const target = join(root, out);
        if (arrived) {
          try {
            putInPlace(arrival, target);
          } catch (error) {
            all = false;
            say(notPutInPlace(out, error));
          }
        } else {
          try {
            rmSync(target, { recursive: true, force: true });
            say(`[in-image] the command left no ${out}`);
          } catch (error) {
            all = false;
            say(
              `[in-image] the command left no ${out}, and the one here could not be removed: ${messageOf(error)}`,
            );
          }
        }
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }
  return all;
}
