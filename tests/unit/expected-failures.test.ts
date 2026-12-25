import { expect, it } from 'vitest';
import { createExpectedFailures } from '../../cypress/support/expected-failures';

const SITE = 'http://localhost:4321';
// A ledger that expects each of these [status, path] pairs.
const expecting = (...failures: [number, string][]) => {
  const expected = createExpectedFailures();
  for (const [status, path] of failures) expected.expect(status, path);
  return expected;
};

it('takes nothing and misses nothing when nothing was expected', () => {
  const expected = expecting();
  expect(expected.take(404, `${SITE}/a`)).toBe(false);
  expect(expected.unmet()).toEqual([]);
});

it('lets through the one response that was expected, and not the same failure again', () => {
  const expected = expecting([404, '/a']);
  expect([1, 2].map(() => expected.take(404, `${SITE}/a`))).toEqual([true, false]);
  expect(expected.unmet()).toEqual([]);
});

it('answers twice for an expectation made twice, and matches a query that the expectation names', () => {
  const expected = expecting([404, '/s?q=x'], [404, '/s?q=x']);
  expect([1, 2, 3].map(() => expected.take(404, `${SITE}/s?q=x`))).toEqual([true, true, false]);
});

it.each([
  ['another status', 500, `${SITE}/a`],
  ['a deeper path', 404, `${SITE}/a/b`],
  ['a trailing slash', 404, `${SITE}/a/`],
  ['a query', 404, `${SITE}/a?x=1`],
  ['an address that does not parse', 404, 'not a url'],
])(
  'does not take %s for the expected one, and reports what never came once, in the order it was expected',
  (_label, status, url) => {
    const expected = expecting([404, '/a'], [410, '/b']);
    expect(expected.take(status, url)).toBe(false);
    expect([expected.unmet(), expected.unmet()]).toEqual([
      ['the 404 expected from /a never came', 'the 410 expected from /b never came'],
      [],
    ]);
  },
);
