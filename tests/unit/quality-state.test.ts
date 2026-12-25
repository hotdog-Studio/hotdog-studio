import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SUMMARY_PATH, toQualityState } from '../../src/lib/quality-state';

const text = readFileSync('fixtures/quality/summary.json', 'utf8');

describe('toQualityState', () => {
  it('a 200 the parser accepts is the results', () =>
    expect(toQualityState({ status: 200, text })).toEqual({
      kind: 'results',
      summary: JSON.parse(text),
    }));

  it('a request that failed is "none"', () =>
    expect(toQualityState(undefined)).toEqual({ kind: 'none' }));

  // 404 from a build with no summary, 204 from the container (§4.2). The body is a good summary
  // each time, so the status alone decides.
  it.each([204, 404, 500, 304, 206])('a %i is "none", whatever its body', (status) =>
    expect(toQualityState({ status, text })).toEqual({ kind: 'none' }),
  );

  it.each([
    ['an empty body', ''],
    ['a page from a proxy', '<!doctype html><title>Sign in</title>'],
    ['half a file', text.slice(0, 200)],
    ['JSON that is not a summary', 'null'],
    ['a later schema version', text.replace('"schemaVersion": 1', '"schemaVersion": 2')],
  ])('a 200 holding %s is "unreadable"', (_label, body) =>
    expect(toQualityState({ status: 200, text: body })).toEqual({ kind: 'unreadable' }),
  );

  it('asks for the summary at the address the site serves it from', () =>
    expect(SUMMARY_PATH).toBe('/quality/summary.json'));
});
