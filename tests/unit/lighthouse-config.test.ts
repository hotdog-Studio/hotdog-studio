import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { defaultSettings } from 'lighthouse/core/config/constants.js';
import defaultConfig from 'lighthouse/core/config/default-config.js';
import { afterAll, describe, expect, it } from 'vitest';
import { builtPages, lighthouseConfig, measuredPages } from '../../scripts/prod/lighthouse-config';

const BUILT = {
  products: ['open-macro-builder', 'aim'],
  sideProjectPages: ['zeta', 'alpha'],
  albums: [
    { slug: 'older', date: '2024-09-01' },
    { slug: 'newer', date: '2025-06-14' },
  ],
};
const ORIGIN = 'http://127.0.0.1:8088';
const median = (limit: object) => ['error', { ...limit, aggregationMethod: 'median' }];

describe('measuredPages', () => {
  it('measures home, the first product page, the first page under /side-projects, the newest album, About and /quality, each to the budgets of spec §8.7', () => {
    expect(measuredPages(BUILT)).toEqual([
      { path: '/', performance: 0.95, scriptBytes: 15_000 },
      { path: '/products/aim', performance: 0.95, scriptBytes: 15_000 },
      { path: '/side-projects/alpha', performance: 0.95, scriptBytes: 15_000 },
      { path: '/photos/newer', performance: 0.9, scriptBytes: 15_000 },
      { path: '/about', performance: 0.95, scriptBytes: 0 },
      { path: '/quality', performance: 0.95, scriptBytes: 15_000 },
    ]);
  });

  it('measures a build with no page under /side-projects without one, and refuses a build with no product page or no album', () => {
    expect(measuredPages({ ...BUILT, sideProjectPages: [] }).map(({ path }) => path)).toEqual([
      '/',
      '/products/aim',
      '/photos/newer',
      '/about',
      '/quality',
    ]);
    expect(() => measuredPages({ ...BUILT, products: [] })).toThrow(
      'The build has no product page for Lighthouse to measure',
    );
    expect(() => measuredPages({ ...BUILT, albums: [] })).toThrow(
      'The build has no album for Lighthouse to measure',
    );
  });
});

describe('lighthouseConfig', () => {
  const { collect, assert, upload } = lighthouseConfig(ORIGIN, measuredPages(BUILT)).ci;

  it('runs each page three times on the candidate, reports errors to nobody, and writes its reports to a folder and nowhere else', () => {
    expect(collect).toEqual({
      url: [
        '/',
        '/products/aim',
        '/side-projects/alpha',
        '/photos/newer',
        '/about',
        '/quality',
      ].map((path) => `${ORIGIN}${path}`),
      numberOfRuns: 3,
      settings: {
        chromeFlags: '--no-sandbox',
        enableErrorReporting: false,
        disableFullPageScreenshot: true,
        skipAudits: ['final-screenshot', 'screenshot-thumbnails'],
      },
    });
    expect(upload).toEqual({ target: 'filesystem', outputDir: 'reports/lighthouse' });
  });

  // Its reports are attached to a public release, and the pages show the owner's photos. A name that
  // the installed Lighthouse does not know would be passed over in silence, so each is asked of it.
  it('has no picture of a page taken, by the names that the installed Lighthouse has for them, and none of them weighs in a score', () => {
    const { skipAudits } = collect.settings;
    expect(Object.keys(defaultSettings)).toEqual(
      expect.arrayContaining(['disableFullPageScreenshot', 'skipAudits']),
    );
    const audits = (defaultConfig.audits ?? []).filter((audit) => typeof audit === 'string');
    expect(audits.filter((audit) => audit.includes('screenshot')).sort()).toEqual(
      [...skipAudits].sort(),
    );
    const weights = Object.values(defaultConfig.categories ?? {})
      .flatMap(({ auditRefs }) => auditRefs)
      .filter(({ id }) => skipAudits.includes(id))
      .map(({ weight }) => weight);
    expect(weights).toEqual([0, 0]);
  });

  it('holds every page to the four budgets that all pages share, by the median of its runs', () => {
    expect(assert.assertMatrix[0]).toEqual({
      matchingUrlPattern: '.*',
      assertions: {
        'categories:accessibility': median({ minScore: 1 }),
        'categories:best-practices': median({ minScore: 0.95 }),
        'categories:seo': median({ minScore: 0.95 }),
        'cumulative-layout-shift': median({ maxNumericValue: 0.05 }),
      },
    });
  });

  it("holds each page to its own two budgets, by a pattern that is that page's whole address", () => {
    const own = assert.assertMatrix.slice(1);
    const matched = (address: string) =>
      own.filter(({ matchingUrlPattern }) => new RegExp(matchingUrlPattern).test(address));
    // The home page's pattern must not be the start of every address.
    expect(collect.url.map((address) => matched(address).length)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(matched(`${ORIGIN}/photos/newer`)[0]?.assertions).toEqual({
      'categories:performance': median({ minScore: 0.9 }),
      'resource-summary:script:size': median({ maxNumericValue: 15_000 }),
    });
    expect(matched(`${ORIGIN}/about`)[0]?.assertions).toEqual({
      'categories:performance': median({ minScore: 0.95 }),
      'resource-summary:script:size': median({ maxNumericValue: 0 }),
    });
  });
});

describe('builtPages', () => {
  const root = mkdtempSync(join(tmpdir(), 'lighthouse-pages-'));
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  const write = (file: string, content = '') => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  };
  const albums = [{ slug: 'newer', date: '2025-06-14' }];
  write('photos.json', JSON.stringify({ albums }));
  write('dist/products/index.html');
  write('dist/products/aim/index.html');
  write('dist/products/pictures/shot.webp');
  write('built/products/aim/index.html');
  write('built/side-projects/index.html');
  write('built/side-projects/keybrook/index.html');
  write('built/side-projects/cypress-framework/index.html');
  write('built/side-projects/pictures/shot.webp');

  it('takes the product pages from the folders of the build that hold a page, the albums from the manifest, and no side-project page where there is no folder of them', () => {
    expect(builtPages(join(root, 'dist'), join(root, 'photos.json'))).toEqual({
      products: ['aim'],
      sideProjectPages: [],
      albums,
    });
  });

  it('takes every page under side-projects, case study or side project, and measures the first by name', () => {
    const built = builtPages(join(root, 'built'), join(root, 'photos.json'));
    expect([...built.sideProjectPages].sort()).toEqual(['cypress-framework', 'keybrook']);
    expect(measuredPages(built).map(({ path }) => path)).toContain(
      '/side-projects/cypress-framework',
    );
  });
});
