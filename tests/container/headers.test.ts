import { describe, expect, it } from 'vitest';
import { CONTAINER, firstAddress, get, isHashed, isPhoto } from './site';

// Spec §10.2, word for word.
const SECURITY = {
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://img.shields.io https://github.com; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};
// A header sent twice reads as its value twice over, so equality also says "once".
const security = (response: Response) =>
  Object.fromEntries(Object.keys(SECURITY).map((name) => [name, response.headers.get(name)]));
const asset = firstAddress(
  'hashed stylesheet',
  (address) => isHashed(address) && address.endsWith('.css'),
);
const photo = firstAddress('photo', isPhoto);
/** Asks, and expects that status with each of the four headers once and no version of the server. */
async function carries(status: number, path: string, init = {}): Promise<void> {
  const response = await get(path, init);
  expect([response.status, security(response)]).toEqual([status, SECURITY]);
  expect(response.headers.get('server') ?? '').not.toMatch(/\d/);
}

describe('security headers', () => {
  it.each([
    ['the home page', 200, '/', {}],
    ['a page', 200, '/about', {}],
    ['a hashed file', 200, asset, {}],
    ['a photo', 200, photo, {}],
    ['an unknown address', 404, '/no-such-page', {}],
    ['a redirect', 301, '/about/', {}],
    ['a HEAD request for a page', 200, '/about', { method: 'HEAD' }],
    ['a HEAD request for an unknown address', 404, '/no-such-page', { method: 'HEAD' }],
    ['part of a photo', 206, photo, { headers: { Range: 'bytes=0-99' } }],
    ['a method the site does not take', 405, '/about', { method: 'POST' }],
  ] as const)(
    '%s carries each of the four once, and no version of its server',
    (_kind, status, path, init) => carries(status, path, init),
  );
  // A release has the summary, and a proxy answers an address it cannot read by itself, so a
  // site that somebody else runs is not asked for these two.
  it.skipIf(CONTAINER === undefined).each([
    ['the summary that is not there', 204, '/quality/summary.json'],
    ['an address that cannot be read, refused before any location is chosen', 400, '/%zz'],
  ] as const)('%s carries them too', (_kind, status, path) => carries(status, path));
  it.each([
    ['a page', '/about'],
    ['a photo', photo],
  ])('%s that has not changed carries them too', async (_kind, path) => {
    const etag = (await get(path)).headers.get('etag') ?? '';
    await carries(304, path, { headers: { 'If-None-Match': etag } });
  });
});
