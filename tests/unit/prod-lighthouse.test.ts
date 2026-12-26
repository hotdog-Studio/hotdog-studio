import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { inCheckout } from '../../scripts/checkout';

/** How long the gate is given to end by itself. */
const LIMIT_MS = 20_000;
/** Not an address of the machine itself, so the gate opens its forwarder. Nothing is asked of it. */
const CANDIDATE = 'http://hotdog-studio-candidate-00000000:8080';
const MANIFEST = JSON.stringify({ albums: [{ slug: 'newer', date: '2025-06-14' }] });

const folders: string[] = [];
afterAll(() => {
  for (const folder of folders) rmSync(folder, { recursive: true, force: true });
});

function folderWith(files: Record<string, string>): string {
  const folder = mkdtempSync(join(tmpdir(), 'lighthouse-gate-'));
  folders.push(folder);
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, file)), { recursive: true });
    writeFileSync(join(folder, file), content);
  }
  return folder;
}

/**
 * One run of the gate in `folder`, as one Node process with tsx loaded into it, so that the process
 * that is killed at the limit is all there is to kill.
 */
function gateIn(folder: string, inherited: NodeJS.ProcessEnv = {}) {
  const loader = pathToFileURL(inCheckout('node_modules/tsx/dist/loader.mjs')).href;
  return spawnSync(
    process.execPath,
    ['--import', loader, inCheckout('scripts/prod/lighthouse.ts')],
    {
      cwd: folder,
      env: { ...process.env, ...inherited, CANDIDATE_URL: CANDIDATE },
      encoding: 'utf8',
      timeout: LIMIT_MS,
      killSignal: 'SIGKILL',
    },
  );
}

describe('the Lighthouse gate, where the candidate is reached through its forwarder', () => {
  it.each<[string, Record<string, string>, string]>([
    ['no build at all', {}, 'photos.json'],
    [
      'a build with no product page',
      { 'src/generated/photos.json': MANIFEST },
      'The build has no product page for Lighthouse to measure',
    ],
    [
      // A file stands where the folder of the reports is to be made.
      'a report that cannot be written',
      { 'src/generated/photos.json': MANIFEST, 'dist/products/aim/index.html': '', reports: '' },
      'mkdir',
    ],
  ])(
    'ends by itself, with a failure that says why, given %s',
    (_, files, why) => {
      const run = gateIn(folderWith(files));
      expect(run.error, `still running after ${LIMIT_MS / 1000} s`).toBeUndefined();
      expect(run.status).toBe(1);
      expect(run.stderr).toContain(why);
    },
    LIMIT_MS + 10_000,
  );

  it(
    'names an LHCI_ setting that it inherited and left out, and never its value',
    () => {
      // A report that cannot be written, so that Lighthouse CI itself is never started.
      const folder = folderWith({
        'src/generated/photos.json': MANIFEST,
        'dist/products/aim/index.html': '',
        reports: '',
      });
      const run = gateIn(folder, { LHCI_UPLOAD__TOKEN: 'not-to-be-printed' });
      expect(run.error, `still running after ${LIMIT_MS / 1000} s`).toBeUndefined();
      expect(run.stderr).toContain('LHCI_UPLOAD__TOKEN');
      expect(run.stderr + run.stdout).not.toContain('not-to-be-printed');
    },
    LIMIT_MS + 10_000,
  );
});
