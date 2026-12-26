import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { pageFiles } from '../../scripts/prod/routes';
import {
  missingFiles,
  placeholderCount,
  placeholderProblems,
  placeholdersIn,
} from '../../scripts/quality/placeholder-rules';

describe('the placeholder gate', () => {
  const build = mkdtempSync(join(tmpdir(), 'placeholders-'));
  afterAll(() => rmSync(build, { recursive: true, force: true }));

  it('finds each text that was left for the owner, and says how often it stands in a page', () => {
    const html =
      '<p>TODO(thomas): a tagline</p><a href="https://www.linkedin.com/in/TODO">LinkedIn</a><!-- prompt: say why --><p>TODO(thomas)</p>';
    expect(placeholdersIn('index.html', html)).toEqual([
      { page: 'index.html', marker: 'TODO(thomas)', count: 2 },
      { page: 'index.html', marker: 'linkedin.com/in/TODO', count: 1 },
      { page: 'index.html', marker: '<!-- prompt:', count: 1 },
    ]);
    expect(
      placeholdersIn('about/index.html', '<p>Nothing to do: a TODO list is not a placeholder.</p>'),
    ).toEqual([]);
  });

  it('reports the CV as missing until the file is in the build', () => {
    const site = { cv: '/cv/a-cv.pdf' };
    expect(missingFiles(build, site)).toEqual(['/cv/a-cv.pdf']);
    mkdirSync(join(build, 'cv'));
    writeFileSync(join(build, 'cv/a-cv.pdf'), '');
    expect(missingFiles(build, site)).toEqual([]);
  });

  it('fails for a placeholder, for a missing file, and for a build with no page in it, and passes a clean build', () => {
    const finding = { page: 'index.html', marker: 'TODO(thomas)', count: 2 };
    const report = {
      pagesRead: 3,
      findings: [finding, { ...finding, page: 'about/index.html', count: 1 }],
      missingFiles: ['/cv/a-cv.pdf'],
    };
    expect([placeholderCount(report), placeholderProblems(report)]).toEqual([
      4,
      [
        'index.html: "TODO(thomas)" 2 times',
        'about/index.html: "TODO(thomas)" once',
        '/cv/a-cv.pdf is linked from the site and is not in the build',
      ],
    ]);
    expect(placeholderProblems({ pagesRead: 0, findings: [], missingFiles: [] })).toEqual([
      'read no page',
    ]);
    expect(placeholderProblems({ pagesRead: 3, findings: [], missingFiles: [] })).toEqual([]);
  });

  it('refuses a folder with no page in it, or one that is not there', () => {
    expect(() => pageFiles(join(build, 'cv'))).toThrow('holds no page. Run `npm run build` first');
    expect(() => pageFiles(join(build, 'no-such-folder'))).toThrow('holds no page');
  });
});
