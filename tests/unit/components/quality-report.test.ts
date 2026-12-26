import { afterEach, describe, expect, it, vi } from 'vitest';
import QualityReport from '../../../src/components/QualityReport.astro';
import { drawAnswer, drawQuality, formatBuiltAt } from '../../../src/lib/quality-draw';
import { QUALITY_GATES } from '../../../src/lib/quality-gates';
import type { Gate, QualitySummary } from '../../../src/lib/quality-schema';
import type { QualityState } from '../../../src/lib/quality-state';
import { renderHtml } from '../../support/render';

// Not the site's own, so a component that hard-codes one cannot pass.
const REPOSITORY = 'https://github.com/example/site';
const IDS = QUALITY_GATES.map(({ id }) => id);
const LINE = '[data-quality-status]';

/** A passed gate with one figure. */
const gate = (id: string, change: Partial<Gate> = {}): Gate => ({
  id,
  label: `Label of ${id}`,
  status: 'passed',
  figures: [{ label: 'Checked', value: '3' }],
  detail: {},
  ...change,
});

/** A run of these gates, with a build and counts that are not the fixture's. */
const summary = (gates: Gate[]): QualitySummary => ({
  schemaVersion: 1,
  build: {
    number: '42',
    commit: 'abc1234def5678',
    commitUrl: 'https://github.com/example/site/commit/abc1234def5678',
    builtAt: '2026-12-20T15:03:59+01:00',
    ci: 'Jenkins',
  },
  gates,
  content: {
    products: 3,
    caseStudies: 1,
    sideProjects: 4,
    albums: 2,
    photos: 30,
    photosWithAlt: 28,
  },
});

/** The component as served, or with a state drawn into it. */
async function report(state?: QualityState): Promise<HTMLElement> {
  const doc = await renderHtml(QualityReport, { repository: REPOSITORY });
  const root = doc.querySelector<HTMLElement>('[data-quality]');
  if (!root) throw new Error('The component rendered no [data-quality].');
  if (state) drawQuality(root, state);
  return root;
}

const drawn = (gates: Gate[]) => report({ kind: 'results', summary: summary(gates) });
const hidden = (root: Element) =>
  root.querySelector('[data-quality-content]')?.hasAttribute('hidden');
const collapse = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();
const texts = (root: Element, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => collapse(element.textContent));
const attributes = (root: Element, selector: string, name: string) =>
  [...root.querySelectorAll(selector)].map((element) => element.getAttribute(name));

describe('QualityReport', () => {
  it('as served: every gate has its name, its sentence and empty places for its result, and the counts are out of sight', async () => {
    const root = await report();
    expect([attributes(root, '[data-gate]', 'data-gate'), texts(root, '[data-gate] > h2')]).toEqual(
      [IDS, QUALITY_GATES.map(({ label }) => label)],
    );
    expect(texts(root, '[data-gate] > [data-gate-description]')).toEqual(
      QUALITY_GATES.map(({ description }) => description),
    );
    expect([texts(root, '[data-gate-status]'), texts(root, '[data-gate-figures]')]).toEqual([
      IDS.map(() => ''),
      IDS.map(() => ''),
    ]);
    expect([attributes(root, LINE, 'role'), texts(root, LINE), hidden(root)]).toEqual([
      ['status'],
      [''],
      true,
    ]);
    expect(texts(root, '[data-quality-content] dt')).toEqual([
      'Products',
      'Case studies',
      'Side projects',
      'Albums',
      'Photos',
      'Photos with alt text',
    ]);
    expect(attributes(root, 'noscript a', 'href')).toEqual(['/quality/summary.json']);
  });

  it('as served: names its lists and section for a screen reader, and hands the script the repository', async () => {
    const root = await report();
    expect(root.getAttribute('data-repository')).toBe(REPOSITORY);
    expect([
      attributes(root, 'ul', 'role'),
      attributes(root, 'ul', 'aria-label'),
      attributes(root, '[data-quality-content]', 'aria-labelledby'),
      attributes(root, '[data-quality-content] > h2', 'id'),
      texts(root, '[data-quality-content] > h2'),
    ]).toEqual([
      ['list'],
      ['Gates'],
      ['quality-content-heading'],
      ['quality-content-heading'],
      ['In this build'],
    ]);
    expect(attributes(root, '[data-quality-content] dd', 'data-count')).toEqual([
      'products',
      'caseStudies',
      'sideProjects',
      'albums',
      'photos',
      'photosWithAlt',
    ]);
    expect(texts(root, 'noscript p')).toEqual([
      'The results are filled in by a script. Read the raw results.',
    ]);
  });
});

describe('drawQuality', () => {
  it('results: names the build, with the commit as a link and the time in UTC, and shows the six counts', async () => {
    const root = await drawn([gate('unit')]);
    expect(texts(root, LINE)).toEqual([
      'Build 42, commit abc1234, built 2026-12-20 14:03 UTC by Jenkins.',
    ]);
    expect([texts(root, `${LINE} a`), attributes(root, `${LINE} a`, 'href')]).toEqual([
      ['abc1234'],
      ['https://github.com/example/site/commit/abc1234def5678'],
    ]);
    expect(attributes(root, `${LINE} time`, 'datetime')).toEqual(['2026-12-20T15:03:59+01:00']);
    expect([hidden(root), texts(root, '[data-quality-content] dd')]).toEqual([
      false,
      ['3', '1', '4', '2', '30', '28'],
    ]);
  });

  it('results: gives a gate its status as a word and its figures as they come, and "Not run" to a listed gate the summary lacks', async () => {
    const figures = [
      { label: 'Tests', value: '707' },
      { label: 'Failed', value: '0' },
    ];
    const root = await drawn([
      gate('unit', { figures }),
      gate('e2e', { status: 'failed' }),
      gate('visual', { status: 'missing', figures: [] }),
    ]);
    expect(texts(root, '[data-gate-status]')).toEqual([
      'Passed',
      'Failed',
      ...IDS.slice(2).map(() => 'Not run'),
    ]);
    expect(texts(root, '[data-gate="unit"] [data-gate-figures]')).toEqual(['Tests 707, Failed 0']);
    expect(texts(root, '[data-gate="unit"] [data-gate-figures] > span')).toEqual([
      'Tests 707',
      'Failed 0',
    ]);
    expect([
      texts(root, '[data-gate="visual"] [data-gate-figures]'),
      texts(root, '[data-gate="a11y"] [data-gate-figures]'),
    ]).toEqual([[''], ['']]);
  });

  it('results: a gate the page does not list follows the others under its own label, with no sentence', async () => {
    const root = await drawn([
      gate('later-one'),
      gate('unit'),
      gate('later-two', { status: 'failed' }),
    ]);
    expect(attributes(root, '[data-gate]', 'data-gate')).toEqual([
      ...IDS,
      'later-one',
      'later-two',
    ]);
    expect(texts(root, '[data-gate="later-two"] > *')).toEqual([
      'Label of later-two',
      'Failed',
      'Checked 3',
    ]);
    // The gate it was copied from keeps its own sentence.
    expect(root.querySelectorAll('[data-gate-description]')).toHaveLength(IDS.length);
  });

  it('results: puts text in as text, never as markup', async () => {
    const markup = '<img src="x" onerror="alert(1)">';
    const root = await drawn([
      gate('unit', { figures: [{ label: markup, value: markup }] }),
      gate('later', { label: markup }),
    ]);
    expect([root.querySelector('img'), texts(root, '[data-gate="later"] > h2')]).toEqual([
      null,
      [markup],
    ]);
    expect(texts(root, '[data-gate="unit"] [data-gate-figures]')).toEqual([`${markup} ${markup}`]);
  });

  it.each([
    [
      'none',
      'No pipeline results were published with this build. View the repository',
      'View the repository',
      REPOSITORY,
    ],
    [
      'unreadable',
      'The pipeline results published with this build could not be read. Open the raw file',
      'Open the raw file',
      '/quality/summary.json',
    ],
  ] as const)(
    '%s: says so, links onward and leaves the gates as served',
    async (kind, sentence, name, href) => {
      const root = await report({ kind });
      expect([
        texts(root, LINE),
        texts(root, `${LINE} a`),
        attributes(root, `${LINE} a`, 'href'),
      ]).toEqual([[sentence], [name], [href]]);
      expect([texts(root, '[data-gate-status]'), hidden(root)]).toEqual([IDS.map(() => ''), true]);
    },
  );

  it('sets no style attribute, which the content policy would refuse', async () => {
    const root = await drawn([gate('unit'), gate('later')]);
    expect(root.querySelectorAll('[style]')).toHaveLength(0);
  });
});

describe('formatBuiltAt', () => {
  it.each([
    ['2026-12-20T15:03:59+01:00', '2026-12-20 14:03 UTC'],
    ['2026-12-31T23:30:00-02:00', '2027-01-01 01:30 UTC'],
    ['2026-12-20T14:03Z', '2026-12-20 14:03 UTC'],
  ])('writes %s as %s', (builtAt, text) => expect(formatBuiltAt(builtAt)).toBe(text));
});

describe('drawAnswer', () => {
  afterEach(() => vi.restoreAllMocks());
  const UNREADABLE = [
    'The pipeline results published with this build could not be read. Open the raw file',
  ];
  const answer = { status: 200, text: JSON.stringify(summary([gate('unit')])) };

  it('draws the results of a summary that the parser takes', async () => {
    const root = await report();
    drawAnswer(root, answer);
    expect(texts(root, LINE)).toEqual([
      'Build 42, commit abc1234, built 2026-12-20 14:03 UTC by Jenkins.',
    ]);
  });

  it('says that the results could not be read when something is thrown while they are drawn, and does not go quiet', async () => {
    const root = await report();
    // An engine that the parser's date satisfies and that cannot write the date out.
    vi.spyOn(Date.prototype, 'toISOString').mockImplementation(() => {
      throw new RangeError('Invalid time value');
    });
    drawAnswer(root, answer);
    expect(texts(root, LINE)).toEqual(UNREADABLE);
  });

  it('says the same when something is thrown while they are read', async () => {
    const root = await report();
    // The parser asks the engine whether the build time is one. An engine that throws there is not
    // caught by the parser.
    vi.spyOn(Date, 'parse').mockImplementation(() => {
      throw new RangeError('Invalid time value');
    });
    drawAnswer(root, answer);
    expect(texts(root, LINE)).toEqual(UNREADABLE);
  });
});
