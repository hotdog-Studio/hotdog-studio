import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ask, built, CONTAINER, firstAddress, get, isHashed, isPhoto } from './site';

// The first project page of the build, such as /projects/aim.
const project = firstAddress('project page', (address) => /^\/projects\/[^/]+$/.test(address));
const photo = firstAddress('photo', isPhoto);
const album = photo.replace(/\/[^/]+$/, '');
const bytes = async (response: Response): Promise<Buffer> =>
  Buffer.from(await response.arrayBuffer());
const answer = async (path: string, init = {}): Promise<[number, string | null]> => {
  const response = await get(path, init);
  return [response.status, response.headers.get('location')];
};

describe('routing', () => {
  it.each([
    ['/', 'index.html'],
    ['/about', 'about/index.html'],
    [project, `${project.slice(1)}/index.html`],
  ])('%s answers 200 with its own page and no redirect', async (path, file) => {
    const response = await get(path);
    expect([
      response.status,
      response.headers.get('location'),
      response.headers.get('content-type'),
    ]).toEqual([200, null, 'text/html']);
    expect((await bytes(response)).equals(built(file))).toBe(true);
  });

  it.each([
    ['/about/', '/about'],
    [`${project}/`, project],
    [`${album}/`, album],
    ['/about/?from=a%20link&x=1', '/about?from=a%20link&x=1'],
    ['/about//', '/about'],
    ['//about/', '/about'],
  ])('%s moves for good to %s, which names no host', async (path, location) => {
    expect(await answer(path)).toEqual([301, location]);
    expect(await answer(path, { method: 'HEAD' })).toEqual([301, location]);
  });

  it.each([
    ['an unknown address', '/no-such-page'],
    ['an old Work address, three folders deep', '/work/fixture/deep'],
    ['an unknown address with a slash on the end', '/no-such-page/'],
    ['a file with a slash on the end', '/favicon.svg/'],
    ['a photo with a slash on the end', `${photo}/`],
    ['the folder of hashed files', '/_astro/'],
    ['a page in other letters', '/About'],
    ['a page that only the base image had', '/50x.html'],
  ])('%s answers 404 with the page that says so, and no redirect', async (_kind, path) => {
    const response = await get(path);
    expect([
      response.status,
      response.headers.get('location'),
      response.headers.get('content-type'),
    ]).toEqual([404, null, 'text/html']);
    expect((await bytes(response)).equals(built('404.html'))).toBe(true);
  });

  // Each would lead off the site if the rule moved anything that ends in a slash: a browser reads
  // `/\host` and `/<tab>/host` as `//host`, which is another site, and `%0D` starts a new header.
  it.each([
    '/%5Cexample.com/',
    '//example.com/',
    '/%2Fexample.com/',
    '/%09/example.com/',
    '/a%0Dset-cookie:x/',
    '/a%3Fb/',
  ])('%s is not a page, so it answers 404 and sends nobody anywhere', async (path) => {
    expect(await answer(path)).toEqual([404, null]);
  });

  // Through somebody else's proxy this says nothing about the container, so it goes with it.
  it
    .skipIf(CONTAINER === undefined)
    .each([
      '/../etc/passwd',
      '/..%2f..%2fetc/passwd',
      '/%2e%2e/%2e%2e/etc/passwd',
      '/about/../../etc/passwd',
    ])('%s, which climbs out of the site, is refused', async (path) => {
    expect(await ask(`GET ${path} HTTP/1.1`, 'Host: site', 'Connection: close')).toMatch(
      /^HTTP\/1\.1 400 /,
    );
  });

  // A release has the file, so a site that somebody else runs is not asked for this.
  it.skipIf(CONTAINER === undefined)(
    'the summary that a candidate does not have answers 204 with nothing in it, whatever is asked of it',
    async () => {
      // The release image adds the file (spec §10.1), so a build that has one is not a candidate's.
      expect(existsSync('dist/quality/summary.json')).toBe(false);
      for (const path of ['/quality/summary.json', '/quality/summary.json?now=1']) {
        const response = await get(path);
        expect([response.status, (await bytes(response)).length]).toEqual([204, 0]);
      }
      expect((await get('/quality/summary.json', { method: 'HEAD' })).status).toBe(204);
    },
  );

  // With `nosniff`, a browser refuses a stylesheet or a script that is served as something else.
  it.each([
    [
      'a stylesheet',
      firstAddress('stylesheet', (address) => isHashed(address) && address.endsWith('.css')),
      'text/css',
    ],
    [
      'a script',
      firstAddress('script', (address) => isHashed(address) && address.endsWith('.js')),
      'application/javascript',
    ],
    [
      'an AVIF photo',
      firstAddress('AVIF photo', (address) => isPhoto(address) && address.endsWith('.avif')),
      'image/avif',
    ],
    [
      'a WebP photo',
      firstAddress('WebP photo', (address) => isPhoto(address) && address.endsWith('.webp')),
      'image/webp',
    ],
    ['the SVG icon', '/favicon.svg', 'image/svg+xml'],
    ['the sitemap', '/sitemap-index.xml', 'text/xml'],
    ['robots.txt', '/robots.txt', 'text/plain'],
  ])('%s is served as what it is', async (_kind, path, type) => {
    const response = await get(path);
    expect([response.status, response.headers.get('content-type')]).toEqual([200, type]);
  });

  it('a HEAD request gets what a GET gets, without the body', async () => {
    const [asked, headed] = [await get('/about'), await get('/about', { method: 'HEAD' })];
    const told = (response: Response) => [
      response.status,
      ...['content-type', 'cache-control', 'etag'].map((name) => response.headers.get(name)),
    ];
    expect([told(headed), (await bytes(headed)).length]).toEqual([told(asked), 0]);
  });

  it('part of a photo is that part', async () => {
    const response = await get(photo, { headers: { Range: 'bytes=0-99' } });
    const whole = built(photo.slice(1));
    expect([response.status, response.headers.get('content-range')]).toEqual([
      206,
      `bytes 0-99/${whole.length}`,
    ]);
    expect((await bytes(response)).equals(whole.subarray(0, 100))).toBe(true);
  });
});
