import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const config = readFileSync('docker/nginx/default.conf', 'utf8').replaceAll('\r\n', '\n');
const snippet = readFileSync('docker/nginx/snippets/security-headers.conf', 'utf8');
const INCLUDE = 'include /etc/nginx/conf.d/snippets/security-headers.conf;';
const YEAR = 'add_header Cache-Control "public, max-age=31536000, immutable";';
const NO_CACHE = 'add_header Cache-Control "no-cache, no-transform" always;';
const NO_STORE = 'add_header Cache-Control "no-store" always;';
const count = (text: string, part: string): number => text.split(part).length - 1;
/** The body of each `location` block, by what it matches. No location in the file holds another. */
const locations = new Map(
  [...config.matchAll(/^ {4}location (.+) \{\n([\s\S]*?)^ {4}\}/gm)].map(
    ([, match = '', body = '']) => [match, body],
  ),
);
const outside = [...locations.values()].reduce((rest, body) => rest.replace(body, ''), config);

// nginx drops every add_header a block inherits as soon as the block has one of its own, so a
// location that left the snippet out would send its Cache-Control and no security header at all.
it('every location includes the security headers once, and says once how long its answers are kept', () => {
  expect(locations.size).toBeGreaterThan(0);
  // Only a `location` indented as this file indents one is read. One written otherwise would go
  // unchecked here, so every line that begins one must be among those read.
  expect(config.match(/^\s*location\s/gm)).toHaveLength(locations.size);
  for (const [match, body] of locations) {
    expect([
      match,
      count(body, INCLUDE),
      count(body, 'add_header '),
      count(body, YEAR) + count(body, NO_CACHE) + count(body, NO_STORE),
    ]).toEqual([match, 1, 1, 1]);
  }
});

it('the server has both too, for an answer made before a location is chosen', () => {
  expect([
    count(outside, INCLUDE),
    count(outside, 'add_header '),
    count(outside, NO_CACHE),
  ]).toEqual([1, 1, 1]);
});

it('the snippet sets the four headers and nothing else, each on every status', () => {
  const headers = snippet.split(/\r?\n/).filter((line) => line.startsWith('add_header '));
  expect(headers.map((line) => line.split(' ')[1])).toEqual([
    'Content-Security-Policy',
    'X-Content-Type-Options',
    'Referrer-Policy',
    'Permissions-Policy',
  ]);
  expect(headers.every((line) => line.endsWith(' always;'))).toBe(true);
});

it('answers /healthz itself with ok, never kept and not logged', () => {
  const body = locations.get('= /healthz') ?? '';
  for (const line of [
    NO_STORE,
    'default_type text/plain;',
    'access_log off;',
    'return 200 "ok\\n";',
  ]) {
    expect(body).toContain(line);
  }
});

it('a year is for a file, never for an error about one: the long header has no `always`', () => {
  expect([count(config, YEAR), count(config, 'immutable" always')]).toEqual([2, 0]);
});
