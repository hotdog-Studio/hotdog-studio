// The two badges under the README's title. The second reads a figure out of the quality summary that
// is attached to the latest release, by a query that shields.io evaluates and that nothing else here
// would notice breaking.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SUMMARY_ASSET } from '../../scripts/ci/release-publish';
import {
  a11yGate,
  containerGate,
  e2eGate,
  lighthouseGate,
  linksGate,
  placeholdersGate,
  privacyGate,
  smokeGate,
  unitGate,
  visualGate,
  type GateResult,
} from '../../scripts/quality/gates';
import { QUALITY_GATES } from '../../src/lib/quality-gates';
import { parseQualitySummary } from '../../src/lib/quality-schema';
import site from '../../src/site.config';

const head = readFileSync('README.md', 'utf8').split(/\r?\n/).slice(0, 6).join('\n');
/** Each badge: the picture's address, and where it leads. */
const badges = [...head.matchAll(/\[!\[[^\]]+\]\(([^)]+)\)\]\(([^)]+)\)/g)].map(
  ([, picture = '', link = '']) => ({ picture: new URL(picture), link }),
);
const [release, tests] = badges;

/**
 * The one shape of query that is used, `$.gates[*].detail.<mark>^.<key>`: of each gate whose detail
 * has `mark`, its `key`. shields.io runs no filter such as `?(@.id=='e2e')`, so the gate is picked
 * by a count that it alone has.
 */
const query = /^\$\.gates\[\*\]\.detail\.(\w+)\^\.(\w+)$/.exec(
  tests?.picture.searchParams.get('query') ?? '',
);
const [, mark = '', key = ''] = query ?? [];

describe("the README's badges", () => {
  it('are two, under the title', () => {
    expect(head.startsWith('# hotdog.studio\n\n[![')).toBe(true);
    expect(badges).toHaveLength(2);
  });

  it('show the latest release, and lead to the releases', () => {
    const repository = new URL(site.repository).pathname;
    expect(release?.picture.href).toBe(`https://img.shields.io/github/v/release${repository}`);
    expect(release?.link).toBe(`${site.repository}/releases`);
  });

  it("read the browser tests from the latest release's summary, and lead to the site's page", () => {
    expect(tests?.picture.origin + (tests?.picture.pathname ?? '')).toBe(
      'https://img.shields.io/badge/dynamic/json',
    );
    expect(tests?.picture.searchParams.get('url')).toBe(
      `${site.repository}/releases/latest/download/${SUMMARY_ASSET}`,
    );
    expect(tests?.picture.searchParams.get('label')).toBe('browser tests');
    expect(tests?.link).toBe(`${import.meta.env.SITE}/quality`);
    expect(query).not.toBeNull();
  });

  it('pick out of a summary that the page can read the number of the browser tests', () => {
    const summary = parseQualitySummary(
      JSON.parse(readFileSync('fixtures/quality/summary.json', 'utf8')),
    );
    const picked = (summary?.gates ?? []).filter(({ detail }) => mark in detail);
    expect(picked.map(({ id }) => id)).toEqual(['e2e']);
    const figure = picked[0]?.figures.find(({ label }) => label === 'Tests')?.value;
    expect(String(picked[0]?.detail[key])).toBe(figure);
  });

  // What the query rests on. A second gate with such a count would put two numbers on the badge.
  it('pick one gate of all that the pipeline writes, whatever their order', () => {
    const counts = { tests: 3, failed: 0, skipped: 1 };
    const results: Record<string, GateResult> = {
      unit: unitGate(counts),
      e2e: e2eGate([counts]),
      visual: visualGate(counts, [{}]),
      a11y: a11yGate(counts, [{ route: '/', state: 'as opened', violations: [] }]),
      smoke: smokeGate(counts, [{ route: '/' }]),
      links: linksGate({ linksChecked: 1, broken: [], placeholders: [{}] }),
      privacy: privacyGate({ filesScanned: 1, withMetadata: [], unknown: [], unreadable: [] }),
      lighthouse: lighthouseGate([{ path: '/', performance: 1, layoutShift: 0 }], 0),
      container: containerGate(counts),
      placeholders: placeholdersGate({
        pagesRead: 1,
        findings: [],
        missingFiles: [],
        noCv: true,
      }),
    };
    expect(Object.keys(results)).toEqual(QUALITY_GATES.map(({ id }) => id));
    const picked = Object.entries(results).filter(([, { detail }]) => mark in detail);
    expect(picked.map(([id]) => id)).toEqual(['e2e']);
    expect(picked[0]?.[1].detail[key]).toBe(3);
  });
});
