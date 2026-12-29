import { describe, expect, it, vi } from 'vitest';
import { built, builtFiles, CONTAINER, docker, get, SECURITY, security } from './site';

describe('/healthz', () => {
  it('answers ok, as text that nobody keeps, with each security header once', async () => {
    const response = await get('/healthz');
    expect([
      response.status,
      response.headers.get('content-type'),
      response.headers.get('cache-control'),
      security(response),
      await response.text(),
    ]).toEqual([200, 'text/plain', 'no-store', SECURITY, 'ok\n']);
  });

  it.each(['/healthz/', '/healthz/x'])(
    '%s is a page that is not there, like any other',
    async (path) => {
      const response = await get(path);
      expect([response.status, response.headers.get('location')]).toEqual([404, null]);
      expect(Buffer.from(await response.arrayBuffer()).equals(built('404.html'))).toBe(true);
    },
  );

  // It is for whatever watches the site, and no part of it.
  it('is in no sitemap, and nothing links to it', () => {
    const read = builtFiles().filter((file) => /\.(html|xml|txt)$/.test(file));
    expect(read).toContain('sitemap-0.xml');
    expect(
      read.filter((file) => /(href="|<loc>)[^"<]*\/healthz/.test(String(built(file)))),
    ).toEqual([]);
  });

  // Somebody else's proxy keeps its own log, so a site that is run elsewhere is not asked.
  it.skipIf(CONTAINER === undefined)(
    'writes no line in the access log',
    { timeout: 30_000 },
    async () => {
      const mark = `probe=${Date.now()}`;
      await get(`/healthz?${mark}`);
      await get(`/about?${mark}`);
      const asked = (): string[] =>
        docker('logs', CONTAINER ?? '')
          .split('\n')
          .filter((line) => line.includes(mark));
      // The page's own line comes, and by then the one before it would have. Each look runs a command
      // of Docker's, which can take a second of its own.
      await vi.waitFor(() => expect(asked().join('\n')).toContain(`/about?${mark}`), {
        timeout: 10_000,
      });
      expect(asked()).toHaveLength(1);
    },
  );
});
