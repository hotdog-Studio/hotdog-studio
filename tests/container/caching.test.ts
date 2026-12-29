import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import {
  addressOf,
  built,
  builtFiles,
  CONTAINER,
  faultsOf,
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
/** What is wrong with how `path` is answered, if it is not there to be kept as `expected` says. */
const faultAt = async (path: string, expected: string): Promise<string | undefined> => {
  const [status, cacheControl] = await caching(path);
  return status === 200 && cacheControl === expected ? undefined : `${status} ${cacheControl}`;
};
const photo = firstAddress('photo', isPhoto);
const asset = firstAddress('hashed file', isHashed);

const OWN = 'https://hotdog.studio';
/**
 * The site's own files that the page in `file` loads and that its `load` event waits for: its
 * scripts, stylesheets and pictures. Lazy pictures are put in as well, which is simpler than
 * leaving them out.
 */
function loadedBy(file: string): string[] {
  const page = new URL(addressOf(file), OWN);
  const { document } = parseHTML(built(file).toString('utf8'));
  const elements = document.querySelectorAll('script[src], link[rel="stylesheet"], img, source');
  return [...elements]
    .flatMap((element) => [
      element.getAttribute('src'),
      element.getAttribute('href'),
      ...(element.getAttribute('srcset') ?? '').split(',').map((one) => one.trim().split(/\s/)[0]),
    ])
    .filter((named): named is string => Boolean(named))
    .map((named) => new URL(named, page))
    .filter((url) => url.origin === OWN)
    .map((url) => url.pathname + url.search);
}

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
      const wrong = await faultsOf(
        addresses,
        (address) => address,
        (address) => faultAt(address, kept.includes(address) ? YEAR : NO_CACHE),
      );
      expect(wrong).toEqual([]);
    },
  );
  // A file that is checked every time is answered 304 to a browser that has it. Cypress now and then
  // loses that answer, and then the page's `load` event never comes.
  it(
    "every file that a page's load waits for is kept for a year",
    { timeout: 120_000 },
    async () => {
      // Each file once, with the first page that loads it.
      const loaded = new Map<string, string>();
      for (const file of builtFiles().filter((name) => name.endsWith('.html'))) {
        for (const address of loadedBy(file)) {
          if (!loaded.has(address)) loaded.set(address, addressOf(file));
        }
      }
      // A walk that found no stylesheet or script, or no AVIF, which only a srcset names, would pass
      // on too little.
      const addresses = [...loaded.keys()];
      expect([
        addresses.some((address) => address.endsWith('.css')),
        addresses.some((address) => address.endsWith('.js')),
        addresses.some((address) => address.endsWith('.avif')),
      ]).toEqual([true, true, true]);
      // The logo at the top is a file among them: one written into the page as data is not asked for.
      const home = parseHTML(built('index.html').toString('utf8')).document;
      expect(home.querySelector('.site-header img.mark')?.getAttribute('src')).toMatch(/\.svg$/);
      const wrong = await faultsOf(
        [...loaded],
        ([address, page]) => `${page} loads ${address}`,
        ([address]) => faultAt(address, YEAR),
      );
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
