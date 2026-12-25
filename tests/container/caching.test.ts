import { describe, expect, it } from 'vitest';
import {
  addressOf,
  builtFiles,
  CONTAINER,
  firstAddress,
  get,
  isHashed,
  isPhoto,
  NO_CACHE,
  YEAR,
} from './site';

const caching = async (path: string, init = {}): Promise<[number, string | null]> => {
  const response = await get(path, init);
  // Only the headers are read, and a body left unread holds its connection until it is collected.
  await response.body?.cancel();
  return [response.status, response.headers.get('cache-control')];
};
const photo = firstAddress('photo', isPhoto);
const asset = firstAddress('hashed file', isHashed);

describe('caching', () => {
  // One request a file: the timeout is for a site with thousands of photos.
  it(
    'every file of the build is kept for a year if its name has a hash or it is a photo, and checked every time if not',
    { timeout: 120_000 },
    async () => {
      const addresses = builtFiles().map(addressOf);
      const kept = addresses.filter((address) => isHashed(address) || isPhoto(address));
      // A build with no hashed file, no photo or nothing else would pass on nothing.
      expect([
        addresses.some(isHashed),
        addresses.some(isPhoto),
        addresses.length > kept.length,
      ]).toEqual([true, true, true]);
      const wrong: string[] = [];
      for (const address of addresses) {
        const [status, cacheControl] = await caching(address);
        if (status !== 200 || cacheControl !== (kept.includes(address) ? YEAR : NO_CACHE))
          wrong.push(`${address}: ${status} ${cacheControl}`);
      }
      expect(wrong).toEqual([]);
    },
  );
  it.each([
    ['an album page, which lives beside its photos', 200, photo.replace(/\/[^/]+$/, '')],
    ['an unknown address', 404, '/no-such-page'],
    ['a redirect', 301, '/about/'],
    ['a hashed file that is not there', 404, '/_astro/gone.0a1b2c3d.css'],
    ['a photo that is not there', 404, photo.replace(/[^/]+$/, '0000000000-480.avif')],
  ])('%s is checked every time', async (_kind, status, path) => {
    expect(await caching(path)).toEqual([status, NO_CACHE]);
  });
  // A release has the file, so a site that somebody else runs is not asked for this.
  it.skipIf(CONTAINER === undefined)(
    'the summary that is not there is checked every time',
    async () => {
      expect(await caching('/quality/summary.json')).toEqual([204, NO_CACHE]);
    },
  );
  it('a photo keeps its year when it is asked for in part, or again, and a hashed file when only its headers are asked for', async () => {
    const etag = (await get(photo)).headers.get('etag') ?? '';
    expect(await caching(photo, { headers: { Range: 'bytes=0-99' } })).toEqual([206, YEAR]);
    expect(await caching(photo, { headers: { 'If-None-Match': etag } })).toEqual([304, YEAR]);
    expect(await caching(asset, { method: 'HEAD' })).toEqual([200, YEAR]);
  });
  it.each([
    ['a hashed file', asset],
    ['a photo', photo],
  ])(
    '%s asked with POST is refused, and the refusal says nothing about how long to keep it',
    async (_kind, path) => {
      expect(await caching(path, { method: 'POST' })).toEqual([405, null]);
    },
  );
});
