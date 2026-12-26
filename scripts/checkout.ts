// Why this file exists. On Windows a folder answers to either case of its drive letter, `c:` or
// `C:`. A console keeps the case that was typed, and so does a program that starts a shell in a
// folder it names that way. Node takes a path as it is given, and Vitest's own code spells the
// drive letter in upper case. So when Node is handed Vitest's own script under `c:`, the same
// modules of Vitest are loaded twice, once from `file:///c:/…` and once from `file:///C:/…`, and
// the copy that a test file imports is not the copy that is running the tests. No test file loads:
// each fails before its first test with `Vitest failed to find the current suite`,
// `Vitest failed to find the runner` or `Cannot read properties of undefined (reading 'config')`.
// So whatever starts Vitest names it by the path that the disk gives.
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * The path of one of the checkout's own files, with the checkout's folder spelt as the disk
 * spells it. `path` is a path inside the checkout. `root` is the checkout's folder, as any
 * spelling that reaches it: the working directory, unless one is given. An absolute `path` comes
 * back as it is: it names a file of its own, which is not the checkout's to spell.
 */
export function inCheckout(path: string, root: string = process.cwd()): string {
  return resolve(realpathSync.native(root), path);
}
