import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MISSING,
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
} from '../../scripts/quality/gates';
import { countJUnit } from '../../scripts/quality/junit';
import {
  PLACEHOLDERS_ALLOWED,
  buildOf,
  contentOf,
  gatesOf,
  splitSideProjectPages,
  verdict,
} from '../../scripts/quality/summarise';
import { QUALITY_GATES } from '../../src/lib/quality-gates';
import { parseQualitySummary, type Gate, type QualitySummary } from '../../src/lib/quality-schema';

const fixture = JSON.parse(readFileSync('fixtures/quality/summary.json', 'utf8')) as QualitySummary;
/** A gate of the fixture summary, without its id and label: what a reader returns. */
const row = (id: string) => {
  const { status, figures, detail } = fixture.gates.find((gate) => gate.id === id) as Gate;
  return { status, figures, detail };
};
const counts = (tests: number, failed = 0, skipped = 0) => ({ tests, failed, skipped });
const clean = { route: '/', state: 'as opened', violations: [] };
const pages = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ ...clean, route: `/page-${index}` }));

describe('countJUnit', () => {
  it("counts the test cases themselves, in Vitest's file and in Cypress's, with a failure, an error and a skipped test each for what it is", () => {
    const vitest = `<?xml version="1.0"?><testsuites name="vitest tests" tests="9" failures="9"><testsuite name="a.test.ts" hostname="machine">
      <testcase classname="a.test.ts" name="passes"/><testcase classname="a.test.ts" name="fails"><failure message="no"><![CDATA[expected </testcase> to be 1]]></failure></testcase>
      <testcase classname="a.test.ts" name="skipped"><skipped/></testcase></testsuite></testsuites>`;
    const cypress = `<testsuites name="e2e firefox" tests="3" failures="1"><testsuite name="Root Suite" tests="0"></testsuite><testsuite name="home" tests="3">
      <testcase name="loads" classname="home"></testcase><testcase name="is pending" classname="home"><skipped/></testcase>
      <testcase name="stops" classname="home"><error message="boom"/></testcase></testsuite></testsuites>`;
    expect([countJUnit(vitest), countJUnit(cypress)]).toEqual([counts(3, 1, 1), counts(3, 1, 1)]);
    expect(countJUnit('<testsuites/>')).toEqual(counts(0));
  });
});

describe('each gate, read from its report', () => {
  it('words a passing run as the fixture summary does, gate by gate', () => {
    expect(unitGate(counts(707))).toEqual(row('unit'));
    expect(e2eGate([counts(112), counts(112, 0, 1), counts(112), counts(112, 0, 5)])).toEqual(
      row('e2e'),
    );
    expect(
      visualGate(
        counts(48),
        Array.from({ length: 48 }, () => ({})),
      ),
    ).toEqual(row('visual'));
    expect(
      a11yGate(counts(34), [
        ...pages(15),
        ...pages(15),
        { route: '/', state: 'control', violations: [{}] },
      ]),
    ).toEqual(row('a11y'));
    expect(smokeGate(counts(17), pages(15))).toEqual(row('smoke'));
    expect(linksGate({ linksChecked: 132, broken: [], placeholders: [] })).toEqual(row('links'));
    expect(
      privacyGate({ filesScanned: 212, withMetadata: [], unknown: [], unreadable: [] }),
    ).toEqual(row('privacy'));
    const measured = [0.97, 0.99, 1, 0.98, 1, 1].map((performance, index) => ({
      path: `/${index}`,
      performance,
      layoutShift: index === 3 ? 0.0149 : 0,
    }));
    expect(lighthouseGate(measured, 0)).toEqual(row('lighthouse'));
    expect(containerGate(counts(21))).toEqual(row('container'));
    expect(
      placeholdersGate({ pagesRead: 15, findings: [], missingFiles: [], noCv: false }),
    ).toEqual(row('placeholders'));
  });

  it('calls a gate whose report is not there missing, never passed', () => {
    const missing = [
      unitGate(undefined),
      e2eGate([]),
      visualGate(counts(48), undefined),
      visualGate(undefined, []),
      a11yGate(counts(34), undefined),
      smokeGate(undefined, []),
      linksGate(undefined),
      privacyGate(undefined),
      lighthouseGate(undefined, 0),
      lighthouseGate([], undefined),
      containerGate(undefined),
      placeholdersGate(undefined),
    ];
    expect(missing).toEqual(missing.map(() => MISSING));
    // One pass of the browser suite that left no report: the suite did not run whole.
    expect(e2eGate([counts(112), undefined, counts(112), counts(112)])).toEqual(MISSING);
  });

  it.each([
    ['a unit test that failed', unitGate(counts(707, 1))],
    ['a run of no tests', unitGate(counts(0))],
    ['a browser test that failed in one pass', e2eGate([counts(112), counts(112, 1)])],
    [
      'a picture that differs',
      visualGate(counts(48, 1), [{}, { problem: 'differs from its baseline' }]),
    ],
    // The JUnit report and the pictures' own are two files, and either can say that a picture differs.
    [
      'a picture that differs where no test failed',
      visualGate(counts(48), [{ problem: 'differs' }]),
    ],
    ['a visual test that was left out', visualGate(counts(48, 0, 1), [{}])],
    ['an accessibility test that was left out', a11yGate(counts(34, 0, 1), pages(15))],
    ['a smoke test that was left out', smokeGate(counts(17, 0, 1), pages(15))],
    ['a run that compared no picture', visualGate(counts(1), [])],
    ['a violation', a11yGate(counts(34, 1), [{ ...clean, violations: [{}] }])],
    ['a check that axe could not decide', a11yGate(counts(34), [{ ...clean, undecided: [{}] }])],
    ['an accessibility run that audited no page', a11yGate(counts(1), [])],
    ['a page with an error', smokeGate(counts(17, 1), pages(15))],
    ['a broken link', linksGate({ linksChecked: 132, broken: [{}], placeholders: [] })],
    ['a run that checked no link', linksGate({ linksChecked: 0, broken: [], placeholders: [] })],
    [
      'a picture with metadata',
      privacyGate({ filesScanned: 212, withMetadata: [{}], unknown: [], unreadable: [] }),
    ],
    [
      'a file of a kind the scan does not know',
      privacyGate({ filesScanned: 212, withMetadata: [], unknown: ['a.jxl'], unreadable: [] }),
    ],
    [
      'a scan of no picture',
      privacyGate({ filesScanned: 0, withMetadata: [], unknown: [], unreadable: [] }),
    ],
    [
      'a budget that Lighthouse found broken',
      lighthouseGate([{ path: '/', performance: 0.5, layoutShift: 0 }], 1),
    ],
    ['a Lighthouse run of no page', lighthouseGate([], 0)],
    ['a container check that failed', containerGate(counts(21, 1))],
    [
      'a placeholder',
      placeholdersGate({
        pagesRead: 15,
        findings: [{ page: 'index.html', marker: 'TODO(thomas)', count: 1 }],
        missingFiles: [],
        noCv: false,
      }),
    ],
    [
      'a file the site links to that is not in the build',
      placeholdersGate({
        pagesRead: 15,
        findings: [],
        missingFiles: ['/cv/a-cv.pdf'],
        noCv: false,
      }),
    ],
  ])('fails for %s', (_what, gate) => expect(gate.status).toBe('failed'));

  it('passes a site with no CV, which the owner may release without one', () => {
    const gate = placeholdersGate({ pagesRead: 15, findings: [], missingFiles: [], noCv: true });
    expect([gate.status, gate.detail]).toEqual(['passed', { pagesRead: 15, placeholders: 0 }]);
  });

  it('names a link that was let through as a placeholder, in a figure of its own, and only then', () => {
    const allowed = linksGate({ linksChecked: 132, broken: [], placeholders: [{}] });
    expect([allowed.status, allowed.figures.at(-1), allowed.detail]).toEqual([
      'passed',
      { label: 'Let through as placeholders', value: '1' },
      { linksChecked: 132, broken: 0, placeholders: 1 },
    ]);
  });

  it('counts the pages that were audited, not the audits, and not the control', () => {
    const audits = [
      { ...clean, state: 'lightbox open', route: '/photos/a' },
      { ...clean, route: '/photos/a' },
      clean,
      { route: '/', state: 'control', violations: [{}, {}] },
    ];
    expect(a11yGate(counts(5), audits).detail).toEqual({ pages: 2, violations: 0 });
  });

  it('counts a check that axe could not decide as a violation, and not one that the control made', () => {
    const audits = [
      { ...clean, undecided: [{}, {}] },
      { ...clean, route: '/about', violations: [{}] },
      { route: '/', state: 'control', violations: [], undecided: [{}] },
    ];
    expect(a11yGate(counts(4, 2), audits).detail).toEqual({ pages: 2, violations: 3 });
  });
});

describe('the summary', () => {
  const passed = gatesOf(Object.fromEntries(QUALITY_GATES.map(({ id }) => [id, row(id)])));
  const withStatus = (id: string, status: Gate['status']) =>
    passed.map((gate) => (gate.id === id ? { ...gate, status } : gate));

  it("lists every gate of the page once, in the page's order, and marks one with no result as missing", () => {
    expect(passed).toEqual(fixture.gates);
    const some = gatesOf({ unit: row('unit'), nonsense: row('unit') });
    expect(some.map(({ id, status }) => [id, status])).toEqual(
      QUALITY_GATES.map(({ id }) => [id, id === 'unit' ? 'passed' : 'missing']),
    );
  });

  it('tells the case studies from the side projects among the pages under side-projects', () => {
    // A side project with no page, as a draft has none, is not counted.
    expect(splitSideProjectPages(['study', 'tool', 'gadget'], ['tool', 'gadget', 'draft'])).toEqual(
      { caseStudies: ['study'], sideProjects: ['tool', 'gadget'] },
    );
  });

  it('is one that the page can read, with the build time in the one form the parser takes', () => {
    const build = buildOf(
      { BUILD_NUMBER: '128', GIT_COMMIT: 'abc1234', JENKINS_URL: 'https://ci.example/' },
      'https://github.com/hotdog-Studio/hotdog-studio',
      new Date('2026-12-20T14:03:00Z'),
    );
    expect(build).toEqual({
      number: '128',
      commit: 'abc1234',
      commitUrl: 'https://github.com/hotdog-Studio/hotdog-studio/commit/abc1234',
      builtAt: '2026-12-20T14:03:00.000Z',
      ci: 'Jenkins',
    });
    const content = contentOf({
      products: ['a', 'b'],
      caseStudies: ['c'],
      sideProjects: [{}, {}, {}],
      albums: [{ photos: [{ altIsFallback: false }, { altIsFallback: true }] }, { photos: [] }],
    });
    expect(content).toEqual({
      products: 2,
      caseStudies: 1,
      sideProjects: 3,
      albums: 2,
      photos: 2,
      photosWithAlt: 1,
    });
    expect(
      parseQualitySummary({
        schemaVersion: 1,
        build,
        gates: withStatus('placeholders', 'failed'),
        content,
      }),
    ).toBeDefined();
  });

  it('a run with no build number is a local run, and links to the repository in place of a commit', () => {
    expect(
      buildOf(
        { BUILD_NUMBER: ' ', CI_NAME: '' },
        'https://github.com/hotdog-Studio/hotdog-studio',
        new Date(0),
      ),
    ).toMatchObject({
      number: 'local',
      commit: 'unknown',
      commitUrl: 'https://github.com/hotdog-Studio/hotdog-studio',
      ci: 'a local run',
    });
  });

  it('names the CI by CI_NAME, which is trimmed and comes before Jenkins', () => {
    const env = { CI_NAME: ' GitHub Actions ', JENKINS_URL: 'https://ci.example/' };
    expect(buildOf(env, 'https://example.com/r', new Date(0)).ci).toBe('GitHub Actions');
  });

  it('passes only when every gate passed', () => {
    expect(verdict(passed, false)).toEqual({ code: 0, placeholdersAllowed: false, lines: [] });
    expect(verdict(withStatus('links', 'failed'), false)).toEqual({
      code: 1,
      placeholdersAllowed: false,
      lines: ['links: failed'],
    });
    expect(verdict(withStatus('lighthouse', 'missing'), true)).toEqual({
      code: 1,
      placeholdersAllowed: false,
      lines: ['lighthouse: no report, so the gate did not run'],
    });
    expect(verdict(withStatus('placeholders', 'failed'), false).code).toBe(1);
  });

  it('with the flag, lets the placeholder gate alone fail, and says loudly that it did', () => {
    expect(verdict(withStatus('placeholders', 'failed'), true)).toEqual({
      code: 0,
      placeholdersAllowed: true,
      lines: PLACEHOLDERS_ALLOWED,
    });
    expect(PLACEHOLDERS_ALLOWED.join(' ')).toMatch(/PLACEHOLDERS ALLOWED.*never one to deploy/);
    // Not a placeholder gate that did not run, and not a second gate beside it.
    expect(verdict(withStatus('placeholders', 'missing'), true).code).toBe(1);
    const two = withStatus('placeholders', 'failed').map((gate) =>
      gate.id === 'links' ? { ...gate, status: 'failed' as const } : gate,
    );
    expect(verdict(two, true)).toMatchObject({ code: 1, placeholdersAllowed: false });
    // The flag changes nothing in a run that passed.
    expect(verdict(passed, true)).toEqual({ code: 0, placeholdersAllowed: false, lines: [] });
  });

  it('passes no list that leaves a gate of the page out, with the flag or without it', () => {
    const none = verdict([], false);
    expect([none.code, none.lines]).toEqual([
      1,
      QUALITY_GATES.map(({ id }) => `${id}: no report, so the gate did not run`),
    ]);
    const short = passed.filter((gate) => gate.id !== 'lighthouse');
    expect(verdict(short, true)).toEqual({
      code: 1,
      placeholdersAllowed: false,
      lines: ['lighthouse: no report, so the gate did not run'],
    });
    // The placeholder gate left out is not the placeholder gate failed.
    expect(
      verdict(
        passed.filter((gate) => gate.id !== 'placeholders'),
        true,
      ).code,
    ).toBe(1);
  });
});
