// `npm run quality:summary` itself, started in a folder of its own: what it writes and removes there,
// and what it says.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { inCheckout } from '../../scripts/checkout';
import { QUALITY_GATES } from '../../src/lib/quality-gates';
import { parseQualitySummary } from '../../src/lib/quality-schema';

/** How long one run is given to end by itself. */
const LIMIT_MS = 20_000;
const SUMMARY = 'reports/quality/summary.json';
const EARLIER = '{ "of": "an earlier run" }';

const folders: string[] = [];
afterAll(() => {
  for (const folder of folders) rmSync(folder, { recursive: true, force: true });
});

function write(folder: string, file: string, content: string): void {
  mkdirSync(dirname(join(folder, file)), { recursive: true });
  writeFileSync(join(folder, file), content);
}

/** A folder with these files, and the one that the program needs beside the reports. */
function folderWith(files: Record<string, string>): string {
  const folder = mkdtempSync(join(tmpdir(), 'quality-summary-'));
  folders.push(folder);
  const all = { 'src/content/side-projects/a-side-project.md': '', ...files };
  for (const [file, content] of Object.entries(all)) write(folder, file, content);
  return folder;
}

/**
 * One run of the program in `folder`, as one Node process with tsx loaded into it, so that the
 * process that is killed at the limit is all there is to kill.
 */
function summaryIn(folder: string, ...options: string[]) {
  const loader = pathToFileURL(inCheckout('node_modules/tsx/dist/loader.mjs')).href;
  const run = spawnSync(
    process.execPath,
    ['--import', loader, inCheckout('scripts/quality/summary.ts'), ...options],
    { cwd: folder, encoding: 'utf8', timeout: LIMIT_MS, killSignal: 'SIGKILL' },
  );
  expect(run.error, `still running after ${LIMIT_MS / 1000} s`).toBeUndefined();
  return run;
}

/** The line that a run printed for a gate. */
const lineOf = (stdout: string, id: string): string | undefined =>
  stdout.split('\n').find((line) => line.startsWith(`${id} `));

describe('the summary program', () => {
  it(
    'given no report at all, writes a summary in which every gate is missing, and fails',
    () => {
      const folder = folderWith({});
      const run = summaryIn(folder);
      expect(run.status).toBe(1);
      for (const { id } of QUALITY_GATES) expect(lineOf(run.stdout, id)).toContain('missing');
      const summary = parseQualitySummary(JSON.parse(readFileSync(join(folder, SUMMARY), 'utf8')));
      expect(summary?.gates.map(({ id, status }) => [id, status])).toEqual(
        QUALITY_GATES.map(({ id }) => [id, 'missing']),
      );
    },
    LIMIT_MS + 10_000,
  );

  it(
    'names a report that is not JSON, and leaves no summary of an earlier run',
    () => {
      const folder = folderWith({
        'reports/privacy.json': '{',
        [SUMMARY]: EARLIER,
        'reports/quality/another.txt': 'left over',
      });
      const run = summaryIn(folder);
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('reports/privacy.json could not be read as JSON');
      expect(existsSync(join(folder, 'reports/quality'))).toBe(false);
    },
    LIMIT_MS + 10_000,
  );

  it(
    'calls the Lighthouse gate missing until the report of each page has a layout shift in it',
    () => {
      const entry = {
        url: 'http://127.0.0.1:8088/',
        isRepresentativeRun: true,
        jsonPath: '/work/.lighthouseci/lhr-1.json',
        summary: { performance: 1 },
      };
      const folder = folderWith({
        'reports/lighthouse/assertions.json': '[]',
        'reports/lighthouse/manifest.json': JSON.stringify([entry]),
      });
      const report = (audits: object) =>
        write(folder, 'reports/lighthouse/lhr-1.json', JSON.stringify({ audits }));
      const lighthouse = () => lineOf(summaryIn(folder).stdout, 'lighthouse');

      expect(lighthouse(), 'with no report of the run').toContain('missing');
      report({});
      expect(lighthouse(), 'with no layout shift in it').toContain('missing');
      report({ 'cumulative-layout-shift': { numericValue: 0.01 } });
      expect(lighthouse(), 'with a layout shift').toContain('passed');
    },
    3 * LIMIT_MS + 10_000,
  );

  it(
    'counts the pages under side-projects as side projects or case studies, by the source each has',
    () => {
      const folder = folderWith({
        'src/generated/photos.json': JSON.stringify({ albums: [] }),
        'dist/side-projects/a-side-project/index.html': '',
        'dist/side-projects/a-case-study/index.html': '',
      });
      summaryIn(folder);
      const summary = parseQualitySummary(JSON.parse(readFileSync(join(folder, SUMMARY), 'utf8')));
      expect(summary?.content).toMatchObject({ caseStudies: 1, sideProjects: 1 });
    },
    LIMIT_MS + 10_000,
  );

  it(
    'refuses an option it does not know, and removes nothing',
    () => {
      const folder = folderWith({ [SUMMARY]: EARLIER });
      const run = summaryIn(folder, '--nonsense');
      expect(run.status).toBe(1);
      expect(run.stderr).toContain('Usage: npm run quality:summary [-- --allow-placeholders]');
      expect(readFileSync(join(folder, SUMMARY), 'utf8')).toBe(EARLIER);
    },
    LIMIT_MS + 10_000,
  );
});
