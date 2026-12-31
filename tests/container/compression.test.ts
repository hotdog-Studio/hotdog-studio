import { describe, expect, it } from 'vitest';
import { ask, CONTAINER, firstAddress, get, isHashed, isPhoto } from './site';

const hashed = (extension: string): string =>
  firstAddress(
    `hashed ${extension} file`,
    (address) => isHashed(address) && address.endsWith(extension),
  );
const encoding = async (
  path: string,
  headers: Record<string, string>,
): Promise<[number, string | null]> => {
  const response = await get(path, { headers });
  return [response.status, response.headers.get('content-encoding')];
};

describe('compression', () => {
  it.each([
    ['a page', 200, '/about'],
    ['a stylesheet', 200, hashed('.css')],
    ['a script', 200, hashed('.js')],
    ['the icon, an SVG', 200, '/favicon.svg'],
    ['the sitemap', 200, '/sitemap-0.xml'],
    ['robots.txt', 200, '/robots.txt'],
    ['the page for an unknown address', 404, '/no-such-page'],
  ])(
    '%s is gzipped for a client that takes gzip, and says that the answer depends on it',
    async (_kind, status, path) => {
      const response = await get(path, { headers: { 'Accept-Encoding': 'gzip' } });
      expect([
        response.status,
        response.headers.get('content-encoding'),
        response.headers.get('vary'),
      ]).toEqual([status, 'gzip', 'Accept-Encoding']);
    },
  );
  it('nothing is compressed for a client that does not ask', async () => {
    expect(await encoding('/about', { 'Accept-Encoding': 'identity' })).toEqual([200, null]);
    expect(await encoding(hashed('.css'), { 'Accept-Encoding': 'identity' })).toEqual([200, null]);
  });
  it.each([
    [
      'an AVIF photo',
      firstAddress('AVIF photo', (address) => isPhoto(address) && address.endsWith('.avif')),
    ],
    [
      'a WebP photo',
      firstAddress('WebP photo', (address) => isPhoto(address) && address.endsWith('.webp')),
    ],
    [
      'a photo to download',
      firstAddress('photo to download', (address) => isPhoto(address) && address.endsWith('.jpg')),
    ],
    ['a PNG', '/og-default.png'],
  ])('%s is never compressed again, even for a client that takes gzip', async (_kind, path) => {
    expect(await encoding(path, { 'Accept-Encoding': 'gzip' })).toEqual([200, null]);
  });
  // How a proxy may ask. nginx's defaults compress for neither.
  it('a proxy that names itself in Via gets gzip too', async () => {
    expect(await encoding('/about', { 'Accept-Encoding': 'gzip', Via: '1.1 a-proxy' })).toEqual([
      200,
      'gzip',
    ]);
  });
  it.skipIf(CONTAINER === undefined)('a proxy that asks in HTTP/1.0 gets gzip too', async () => {
    const head = await ask('GET /about HTTP/1.0', 'Host: site', 'Accept-Encoding: gzip');
    expect([/^HTTP\/1\.1 200 /.test(head), /^Content-Encoding: gzip$/m.test(head)]).toEqual([
      true,
      true,
    ]);
  });
});
