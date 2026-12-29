// What goes into the archive of a release's reports, and the archive itself
// (scripts/ci/release-archive.ts).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { collectReports, packWithTar, type ReportReader } from '../../scripts/ci/release-archive';

/** A reader of a `reports/` folder that holds these files. */
function reader(...files: string[]): ReportReader {
  return {
    read: (path) => (files.includes(path) ? Buffer.from(`content of ${path}`) : undefined),
    list: (folder) =>
      files
        .filter((file) => file.startsWith(`${folder}/`))
        .map((file) => file.slice(folder.length + 1)),
  };
}

const WHOLE = [
  'reports/junit/unit.xml',
  'reports/junit/e2e-chrome.0a1b.xml',
  'reports/lighthouse/127_0_0_1-about-2026.report.html',
  'reports/a11y/results.json',
  'reports/smoke/results.json',
  'reports/links.json',
  'reports/privacy.json',
  'reports/placeholders.json',
  'reports/quality/summary.json',
];

describe('the reports of a release', () => {
  it('are the JUnit files, the HTML reports of Lighthouse, the results as JSON, and a README', () => {
    const { files, missing } = collectReports('0.2.0', reader(...WHOLE));
    expect(missing).toEqual([]);
    expect(files.map(({ name }) => name)).toEqual([
      'README.txt',
      'junit/e2e-chrome.0a1b.xml',
      'junit/unit.xml',
      'lighthouse/127_0_0_1-about-2026.report.html',
      'a11y/results.json',
      'smoke/results.json',
      'links.json',
      'privacy.json',
      'placeholders.json',
      'quality/summary.json',
    ]);
    const unit = files.find(({ name }) => name === 'junit/unit.xml');
    expect(unit?.content.toString()).toBe('content of reports/junit/unit.xml');
    expect(unit?.source).toBe('reports/junit/unit.xml');
  });

  it("leave out screenshots and Lighthouse's JSON, and whatever else is there", () => {
    const more = [
      'reports/lighthouse/127_0_0_1-about-2026.report.json',
      'reports/lighthouse/manifest.json',
      'reports/lighthouse/assertions.json',
      'reports/visual/results.json',
      'reports/visual/home.png',
      'reports/junit/notes.txt',
      'reports/e2e/screenshots/a.png',
    ];
    const { files } = collectReports('0.2.0', reader(...WHOLE, ...more));
    expect(files).toHaveLength(WHOLE.length + 1);
  });

  it('name each file that is not there, and each folder with none', () => {
    const { files, missing } = collectReports('0.2.0', reader('reports/links.json'));
    expect(files.map(({ name }) => name)).toEqual(['README.txt', 'links.json']);
    expect(missing).toEqual([
      'reports/junit/*.xml',
      'reports/lighthouse/*.report.html',
      'reports/a11y/results.json',
      'reports/smoke/results.json',
      'reports/privacy.json',
      'reports/placeholders.json',
      'reports/quality/summary.json',
    ]);
  });

  it('say in the README what each is', () => {
    const readme = collectReports('0.2.0', reader(...WHOLE)).files[0]?.content.toString() ?? '';
    expect(readme).toContain('hotdog.studio v0.2.0');
    for (const part of [
      'junit/',
      'lighthouse/',
      'a11y/results.json',
      'smoke/results.json',
      'links.json',
      'privacy.json',
      'placeholders.json',
      'quality/summary.json',
    ]) {
      expect(readme).toContain(part);
    }
  });

  it('say in the README that no picture of a page is in them', () => {
    const readme = collectReports('0.2.0', reader(...WHOLE)).files[0]?.content.toString() ?? '';
    expect(readme).toContain('No picture of a page is in this archive.');
  });
});

describe('the archive', () => {
  const work = mkdtempSync(join(tmpdir(), 'release-archive-test-'));
  afterAll(() => rmSync(work, { recursive: true, force: true }));

  // Relative names and a working folder: a tar takes `C:\…` for a file on another machine.
  const tar = (...args: string[]): string =>
    execFileSync('tar', args, { cwd: work, encoding: 'utf8' });

  it('is a gzipped tar with one folder of its own name, which holds the files', () => {
    const folder = 'hotdog-studio-v0.2.0-test-reports';
    const archive = packWithTar(folder, [
      { name: 'README.txt', content: Buffer.from('read me') },
      { name: 'junit/unit.xml', content: Buffer.from('<testsuites/>') },
    ]);
    expect([...archive.subarray(0, 2)]).toEqual([0x1f, 0x8b]);
    writeFileSync(join(work, 'out.tar.gz'), archive);
    const names = tar('-tzf', 'out.tar.gz').split(/\r?\n/).filter(Boolean);
    expect(names.filter((name) => !name.endsWith('/')).sort()).toEqual([
      `${folder}/README.txt`,
      `${folder}/junit/unit.xml`,
    ]);
    expect(names.every((name) => name.startsWith(`${folder}/`))).toBe(true);
    tar('-xzf', 'out.tar.gz');
    expect(readFileSync(join(work, folder, 'junit/unit.xml'), 'utf8')).toBe('<testsuites/>');
  });
});
