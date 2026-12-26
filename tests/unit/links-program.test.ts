// The link gate itself, started in a folder of its own against a small server on this machine: that
// it ends, and what it says and writes of an address that keeps asking it to wait.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { inCheckout } from '../../scripts/checkout';
import type { LinkReport } from '../../scripts/prod/link-report';

/** How long the gate is given to end by itself. */
const LIMIT_MS = 30_000;

const cleanUps: (() => void)[] = [];
afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
});

/** One answer, or several: the first to the first request, and so on, and the last from then on. */
type Answers = Answer | Answer[];

interface Answer {
  status: number;
  headers?: Record<string, string>;
  body?: string;
}

/**
 * A site of two pages, each of which links to `/there` and to `paths`, which answer as they are told
 * to. `asked` holds every path asked for, once for each time.
 */
async function siteWith(
  paths: Record<string, Answers>,
): Promise<{ origin: string; asked: string[] }> {
  const asked: string[] = [];
  const html = (body: string): Answer => ({
    status: 200,
    headers: { 'content-type': 'text/html' },
    body: `<!doctype html><html><body>${body}</body></html>`,
  });
  const links = ['/there', ...Object.keys(paths)].map((path) => `<a href="${path}">a link</a>`);
  const server: Server = createServer((request, response) => {
    const path = request.url ?? '';
    asked.push(path);
    const origin = `http://${request.headers.host}`;
    const answers: Record<string, Answers> = {
      '/': html(`<a href="/about">About</a>${links.join('')}`),
      '/about': html(links.join('')),
      '/there': { status: 200 },
      '/sitemap-index.xml': {
        status: 200,
        headers: { 'content-type': 'application/xml' },
        body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url><url><loc>${origin}/about</loc></url></urlset>`,
      },
      ...paths,
    };
    const list = [answers[path] ?? { status: 404 }].flat();
    const time = asked.filter((earlier) => earlier === path).length;
    const { status, headers, body } = list[Math.min(time, list.length) - 1] ?? { status: 404 };
    response.writeHead(status, headers).end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  cleanUps.push(() => {
    server.closeAllConnections();
    server.close();
  });
  return { origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, asked };
}

/** One run of the gate, as one Node process, which is all there is to kill at the limit. */
async function gateAgainst(origin: string) {
  const folder = mkdtempSync(join(tmpdir(), 'link-gate-'));
  cleanUps.push(() => rmSync(folder, { recursive: true, force: true }));
  mkdirSync(join(folder, 'dist'));
  writeFileSync(
    join(folder, 'dist/index.html'),
    '<!doctype html><html><head><link rel="canonical" href="https://hotdog.studio/"></head></html>',
  );
  const loader = pathToFileURL(inCheckout('node_modules/tsx/dist/loader.mjs')).href;
  const gate = spawn(process.execPath, ['--import', loader, inCheckout('scripts/prod/links.ts')], {
    cwd: folder,
    env: { ...process.env, CANDIDATE_URL: origin },
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: LIMIT_MS,
    killSignal: 'SIGKILL',
  });
  let output = '';
  for (const stream of [gate.stdout, gate.stderr]) {
    stream.setEncoding('utf8').on('data', (text: string) => (output += text));
  }
  const ending = await new Promise<number | string | null>((resolve, reject) => {
    gate.once('error', reject);
    gate.once('close', (code, signal) => resolve(code ?? signal));
  });
  const report = () =>
    JSON.parse(readFileSync(join(folder, 'reports/links.json'), 'utf8')) as LinkReport;
  return { ending, output, report };
}

const tooMany = (retryAfter: string): Answer => ({
  status: 429,
  headers: { 'retry-after': retryAfter },
});

describe('the link gate, against addresses that ask it to wait', () => {
  it(
    'asks one that always answers 429 twice more, says each wait, and then reports it as broken with the pages that hold it',
    async () => {
      const { origin, asked } = await siteWith({ '/busy': tooMany('1') });
      const { ending, output, report } = await gateAgainst(origin);
      const busy = `${origin}/busy`;
      expect(ending, output).toBe(1);
      expect(asked.filter((path) => path === '/busy')).toHaveLength(3);
      expect(output).toMatch(/\/busy answered 429: waiting [01] s, then try 2 of 3/);
      expect(output).toMatch(/\/busy answered 429: waiting [01] s, then try 3 of 3/);
      expect(output).toContain(`links: ${busy} still answered 429 at try 3 of 3 (linked from `);
      expect(report().broken).toMatchObject([{ url: busy, status: 429 }]);
      expect(report().broken[0]?.from.length).toBeGreaterThan(0);
      // The rest of the site was checked all the same.
      expect(report().linksChecked).toBe(4);
    },
    LIMIT_MS + 10_000,
  );

  it(
    'does not wait for one that asks for an hour, and does not ask it again',
    async () => {
      const { origin, asked } = await siteWith({ '/closed': tooMany('3600') });
      const { ending, output, report } = await gateAgainst(origin);
      const closed = `${origin}/closed`;
      expect(ending, output).toBe(1);
      expect(asked.filter((path) => path === '/closed')).toHaveLength(1);
      expect(output).toContain(
        `links: ${closed} answered 429 and asked for a wait of 3600 s, and the gate waits 60 s at most (linked from ${origin}/, ${origin}/about)`,
      );
      expect(output).not.toContain('waiting');
      expect(report()).toMatchObject({
        linksChecked: 4,
        broken: [{ url: closed, status: 429, from: [`${origin}/`, `${origin}/about`] }],
      });
    },
    LIMIT_MS + 10_000,
  );

  // linkinator asks another site with HEAD, and follows a HEAD that failed with a GET.
  it(
    'does not ask another site a second time either, once it has given up on it',
    async () => {
      const other = await siteWith({ '/closed': tooMany('3600') });
      const closed = `${other.origin}/closed`;
      const { origin } = await siteWith({ [closed]: { status: 200 } });
      const { ending, output, report } = await gateAgainst(origin);
      expect(ending, output).toBe(1);
      expect(other.asked).toEqual(['/closed']);
      expect(report().broken).toMatchObject([{ url: closed, status: 429 }]);
    },
    LIMIT_MS + 10_000,
  );

  it(
    'counts two 429s and an error as three tries, and waits all the same for another site that answers in time',
    async () => {
      const other = await siteWith({ '/patient': [tooMany('2'), { status: 200 }] });
      const { origin, asked } = await siteWith({
        '/unsteady': [tooMany('0'), tooMany('0'), { status: 500 }],
        [`${other.origin}/patient`]: { status: 200 },
      });
      const { ending, output, report } = await gateAgainst(origin);
      expect(ending, output).toBe(1);
      expect(asked.filter((path) => path === '/unsteady')).toHaveLength(3);
      expect(output).not.toContain('try 4');
      expect(report().broken).toMatchObject([{ url: `${origin}/unsteady`, status: 500 }]);
      expect(other.asked).toEqual(['/patient', '/patient']);
      expect(report().linksChecked).toBe(5);
    },
    LIMIT_MS + 10_000,
  );

  it(
    'ends when it is the sitemap itself that asks for an hour',
    async () => {
      const { origin } = await siteWith({ '/sitemap-index.xml': tooMany('3600') });
      const { ending, output, report } = await gateAgainst(origin);
      expect(ending, output).toBe(1);
      expect(output).toContain(`${origin}/sitemap-index.xml answered 429 and asked for a wait`);
      expect(report().broken).toMatchObject([{ url: `${origin}/sitemap-index.xml`, status: 429 }]);
    },
    LIMIT_MS + 10_000,
  );

  it(
    'passes when nothing is broken, and names an address that turned it away without counting it',
    async () => {
      const { origin } = await siteWith({
        '/walled': { status: 403, headers: { 'cf-mitigated': 'challenge' } },
      });
      const { ending, output, report } = await gateAgainst(origin);
      expect(ending, output).toBe(0);
      expect(output).toMatch(/^links {9}3 links checked, 0 broken, 1 turned away$/m);
      expect(output).toContain(`${origin}/walled answered 403`);
      expect(report().linksChecked).toBe(3);
    },
    LIMIT_MS + 10_000,
  );
});
