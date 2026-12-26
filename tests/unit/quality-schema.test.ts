import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QUALITY_GATES } from '../../src/lib/quality-gates';
import { parseQualitySummary, type Gate, type QualitySummary } from '../../src/lib/quality-schema';

const gate: Gate = {
  id: 'unit',
  label: 'Unit and component tests',
  status: 'passed',
  figures: [{ label: 'Tests', value: '12' }],
  detail: { tests: 12 },
};
const valid: QualitySummary = {
  schemaVersion: 1,
  build: {
    number: '7',
    commit: 'abc1234def5678',
    commitUrl: 'https://github.com/example/site/commit/abc1234def5678',
    builtAt: '2026-12-20T14:03:00Z',
    ci: 'Jenkins',
  },
  gates: [gate],
  content: {
    products: 3,
    caseStudies: 1,
    sideProjects: 4,
    albums: 2,
    photos: 30,
    photosWithAlt: 28,
  },
};
const withBuild = (change: object) => ({ ...valid, build: { ...valid.build, ...change } });
const withGate = (change: object) => ({ ...valid, gates: [{ ...gate, ...change }] });
const withContent = (change: object) => ({ ...valid, content: { ...valid.content, ...change } });
const without = (object: object, key: string) =>
  Object.fromEntries(Object.entries(object).filter(([name]) => name !== key));

describe('parseQualitySummary', () => {
  it('returns a summary it accepts, key for key', () =>
    expect(parseQualitySummary(JSON.parse(JSON.stringify(valid)))).toEqual(valid));

  it('accepts a gate id it does not know, a gate with no figures and a run with no gates', () => {
    const gates = [
      { ...gate, id: 'a-gate-from-the-future' },
      { ...gate, status: 'missing', figures: [], detail: {} },
    ];
    expect([
      parseQualitySummary({ ...valid, gates })?.gates,
      parseQualitySummary({ ...valid, gates: [] })?.gates,
    ]).toEqual([gates, []]);
  });

  it('drops keys it does not know, and keeps a gate detail whole', () => {
    const detail = { pages: [{ path: '/', performance: 0.99 }] };
    const noisy = {
      ...withBuild({ extra: 1 }),
      extra: 1,
      gates: [{ ...gate, extra: 1, detail }],
    };
    expect(parseQualitySummary(noisy)).toEqual({ ...valid, gates: [{ ...gate, detail }] });
  });

  it('drops keys it does not know from a figure and from the counts', () => {
    const noisy = {
      ...withContent({ extra: 1 }),
      gates: [{ ...gate, figures: [{ label: 'Tests', value: '12', extra: 1 }] }],
    };
    expect(parseQualitySummary(noisy)).toStrictEqual(valid);
  });

  it.each([
    '2026-12-20T14:03:00Z',
    '2026-12-20T14:03Z',
    '2026-12-20T14:03:00.123Z',
    '2026-12-20T15:03:59+01:00',
    '2028-02-29T12:00:00Z',
    '2000-02-29T00:00:00Z',
    '2026-12-31T23:59:59.999-12:00',
  ])('accepts the build time %s', (builtAt) => {
    expect(parseQualitySummary(withBuild({ builtAt }))?.build.builtAt).toBe(builtAt);
  });

  it('accepts a commitUrl over plain http, and counts of zero', () => {
    expect(parseQualitySummary(withBuild({ commitUrl: 'http://example.com/c/1' }))).toBeDefined();
    expect(parseQualitySummary(withContent({ photos: 0 }))?.content.photos).toBe(0);
  });

  it.each([
    ['text', JSON.stringify(valid)],
    ['a later schema version', { ...valid, schemaVersion: 2 }],
    ['a schema version as text', { ...valid, schemaVersion: '1' }],
    ['an empty commit', withBuild({ commit: '' })],
    ['a commitUrl that is a script', withBuild({ commitUrl: 'javascript:alert(1)' })],
    ['a build time in words', withBuild({ builtAt: 'December 20, 2026 14:03 UTC' })],
    ['a build time with no zone', withBuild({ builtAt: '2026-12-20T14:03:00' })],
    ['a build time with no time', withBuild({ builtAt: '2026-12-20' })],
    ['a build time in a month that does not exist', withBuild({ builtAt: '2026-13-01T00:00:00Z' })],
    ['a build time in month zero', withBuild({ builtAt: '2026-00-10T00:00:00Z' })],
    ['a build time on day zero', withBuild({ builtAt: '2026-01-00T00:00:00Z' })],
    [
      'a build time on a day its month does not have',
      withBuild({ builtAt: '2026-02-30T00:00:00Z' }),
    ],
    [
      'a build time on the 31st of a month with 30 days',
      withBuild({ builtAt: '2026-06-31T00:00Z' }),
    ],
    [
      'a build time on 29 February of a year that is not a leap year',
      withBuild({ builtAt: '2026-02-29T12:00:00Z' }),
    ],
    [
      'a build time on 29 February of a century year that is not a leap year',
      withBuild({ builtAt: '2100-02-29T00:00:00Z' }),
    ],
    ['a build time at an hour that does not exist', withBuild({ builtAt: '2026-12-20T24:00:00Z' })],
    [
      'a build time at a minute that does not exist',
      withBuild({ builtAt: '2026-12-20T14:60:00Z' }),
    ],
    [
      'a build time at a second that does not exist',
      withBuild({ builtAt: '2026-12-20T14:03:60Z' }),
    ],
    [
      'a build time with an offset that does not exist',
      withBuild({ builtAt: '2026-12-20T14:03:00+24:00' }),
    ],
    [
      'a build time with an offset of sixty minutes',
      withBuild({ builtAt: '2026-01-10T00:00:00+01:60' }),
    ],
    ['a status of its own', withGate({ status: 'skipped' })],
    ['a figure whose value is a number', withGate({ figures: [{ label: 'Tests', value: 12 }] })],
    ['a detail that is a list', withGate({ detail: [12] })],
    ['a count below zero', withContent({ photos: -1 })],
    ['a count that is not whole', withContent({ photos: 1.5 })],
    ['nothing at all', undefined],
    ['null', null],
    ['a list', [valid]],
    ['a build that is null', { ...valid, build: null }],
    ['gates that are not a list', { ...valid, gates: {} }],
    ['a gate that is not an object', { ...valid, gates: [gate, null] }],
    ['figures that are not a list', withGate({ figures: {} })],
    ['a figure that is not an object', withGate({ figures: ['Tests 12'] })],
    ['a figure with an empty label', withGate({ figures: [{ label: '', value: '12' }] })],
    ['a detail that is null', withGate({ detail: null })],
    ['content that is a list', { ...valid, content: [] }],
    ['a count as text', withContent({ photos: '30' })],
    ['a build number that is a number', withBuild({ number: 7 })],
    ['a commitUrl that is not an address', withBuild({ commitUrl: '/commit/abc' })],
    ['a commitUrl of another protocol', withBuild({ commitUrl: 'ftp://example.com/abc' })],
  ])('refuses %s', (_label, value) => expect(parseQualitySummary(value)).toBeUndefined());

  it.each(Object.keys(valid))('refuses a summary with no %s', (key) =>
    expect(parseQualitySummary(without(valid, key))).toBeUndefined(),
  );

  it.each(Object.keys(valid.build))('refuses a build with no %s, or an empty one', (key) => {
    expect(parseQualitySummary({ ...valid, build: without(valid.build, key) })).toBeUndefined();
    expect(parseQualitySummary(withBuild({ [key]: '' }))).toBeUndefined();
  });

  it.each(Object.keys(gate))('refuses a gate with no %s', (key) =>
    expect(parseQualitySummary({ ...valid, gates: [without(gate, key)] })).toBeUndefined(),
  );

  it.each(['id', 'label'])('refuses a gate with an empty %s', (key) =>
    expect(parseQualitySummary(withGate({ [key]: '' }))).toBeUndefined(),
  );

  it.each(Object.keys(valid.content))('refuses counts with no %s', (key) =>
    expect(parseQualitySummary({ ...valid, content: without(valid.content, key) })).toBeUndefined(),
  );

  it('accepts the fixture summary with nothing dropped: a passing run of all ten gates in order, each with a figure', () => {
    const fixture: unknown = JSON.parse(readFileSync('fixtures/quality/summary.json', 'utf8'));
    const summary = parseQualitySummary(fixture);
    expect(summary).toEqual(fixture);
    expect(summary?.gates.map(({ id, label, status }) => [id, label, status])).toEqual(
      QUALITY_GATES.map(({ id, label }) => [id, label, 'passed']),
    );
    expect(summary?.gates.filter(({ figures }) => figures.length === 0)).toEqual([]);
  });
});

describe('what the gates part asked of the parser', () => {
  afterEach(() => vi.restoreAllMocks());

  it('refuses a summary that names a gate twice', () => {
    expect(
      parseQualitySummary({ ...valid, gates: [gate, { ...gate, status: 'failed' }] }),
    ).toBeUndefined();
    expect(
      parseQualitySummary({ ...valid, gates: [gate, { ...gate, id: 'another' }] }),
    ).toBeDefined();
  });

  it('reads a summary in a browser that has no URL.canParse, and still refuses an address that is not one', () => {
    vi.spyOn(URL, 'canParse').mockImplementation(() => {
      throw new TypeError('URL.canParse is not a function');
    });
    expect(parseQualitySummary(valid)).toEqual(valid);
    expect(parseQualitySummary(withBuild({ commitUrl: 'not an address' }))).toBeUndefined();
    expect(parseQualitySummary(withBuild({ commitUrl: 'javascript:alert(1)' }))).toBeUndefined();
  });

  // Node's own Date.parse refuses these three as well, so the rows above would pass with the
  // parser's comparisons taken out. With an engine that takes anything, only the comparisons refuse.
  it.each([
    ['in month zero', '2026-00-10T00:00:00Z'],
    ['on day zero', '2026-01-00T00:00:00Z'],
    ['with an offset of sixty minutes', '2026-01-10T00:00:00+01:60'],
  ])(
    'refuses a build time %s by its own check of the fields, whatever the engine makes of it',
    (_what, builtAt) => {
      vi.spyOn(Date, 'parse').mockReturnValue(0);
      expect(parseQualitySummary(withBuild({ builtAt }))).toBeUndefined();
      expect(parseQualitySummary(valid)).toEqual(valid);
    },
  );
});
