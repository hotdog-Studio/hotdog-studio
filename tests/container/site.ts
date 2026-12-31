// What the container checks share: the site under test, the build it is compared with, and the
// ways of asking each of them.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { connect } from 'node:net';
import { join, relative } from 'node:path';

const DIST = 'dist';

function siteUnderTest(): string {
  const url = process.env.CANDIDATE_URL;
  if (!url) {
    throw new Error('These checks need a running candidate. Run them with `npm run test:prod`');
  }
  return url;
}

export const SITE: string = siteUnderTest();
/** The id of the candidate's container, or undefined for a site that somebody else runs. */
export const CONTAINER: string | undefined = process.env.CANDIDATE_CONTAINER || undefined;

export const YEAR = 'public, max-age=31536000, immutable';
export const NO_CACHE = 'no-cache, no-transform';

/** The four security headers of spec §10.2, by lower-case name, word for word. */
export const SECURITY: Record<string, string> = {
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://img.shields.io https://github.com; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

/** The four as an answer carries them. A header sent twice reads as its value twice over. */
export function security(response: Response): Record<string, string | null> {
  return Object.fromEntries(
    Object.keys(SECURITY).map((name) => [name, response.headers.get(name)]),
  );
}

/** How long one answer is waited for. */
const ANSWER_MS = 30_000;

/** Asks the site for `path` and follows no redirect. */
export function get(
  path: string,
  init?: { method?: 'GET' | 'HEAD' | 'POST'; headers?: Record<string, string> },
): Promise<Response> {
  const signal = AbortSignal.timeout(ANSWER_MS);
  return fetch(`${SITE}${path}`, { ...init, redirect: 'manual', signal });
}

// Why a request failed, in one line. `fetch` says only that it failed, and keeps the reason in the
// error's cause.
function whyNot(error: unknown): string {
  const cause = error instanceof Error ? (error.cause as NodeJS.ErrnoException | undefined) : null;
  const reason = cause?.code || cause?.message;
  return (reason ? `${error} (${reason})` : `${error}`).replace(/\s+/g, ' ');
}

/** How many files faultsOf() asks about at a time. */
const AT_ONCE = 16;

/**
 * A line for each of `files` that something is wrong with, in their order: its name, then what
 * `faultOf` says of it, or that no answer came. Several are asked about at a time, because one after
 * the other the files of a build take minutes to ask a site across the internet about.
 */
export async function faultsOf<File>(
  files: readonly File[],
  nameOf: (file: File) => string,
  faultOf: (file: File) => Promise<string | undefined>,
): Promise<string[]> {
  const lines: (string | undefined)[] = [];
  // One queue, which each of those that ask takes its next file from.
  const queue = files.entries();
  const takeInTurn = async (): Promise<void> => {
    for (const [at, file] of queue) {
      const fault = await faultOf(file).catch((error: unknown) => `no answer, ${whyNot(error)}`);
      if (fault !== undefined) lines[at] = `${nameOf(file)}: ${fault}`;
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, takeInTurn));
  return lines.filter((line) => line !== undefined);
}

/**
 * The status line and the headers that come back for a request written out by hand, one line an
 * argument. `fetch` cannot ask these: it resolves the dots of an address before it sends it, and
 * speaks only HTTP/1.1.
 */
export function ask(...lines: string[]): Promise<string> {
  const { hostname, port, protocol } = new URL(SITE);
  return new Promise((resolve, reject) => {
    let answer = '';
    const socket = connect(
      { host: hostname, port: Number(port || (protocol === 'https:' ? 443 : 80)) },
      () => socket.write(`${lines.join('\r\n')}\r\n\r\n`, 'latin1'),
    );
    socket.setEncoding('latin1');
    socket.on('data', (chunk: string) => {
      answer += chunk;
      const end = answer.indexOf('\r\n\r\n');
      if (end < 0) return;
      socket.destroy();
      resolve(answer.slice(0, end));
    });
    socket.on('error', reject);
    // Does nothing once the answer is in.
    socket.on('close', () => reject(new Error(`The connection closed after "${answer}"`)));
  });
}

/** Every file under dist/, as a path from it with forward slashes, sorted. */
export function builtFiles(): string[] {
  return readdirSync(DIST, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(DIST, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .sort();
}

export function built(file: string): Buffer {
  return readFileSync(join(DIST, file));
}

/** 'index.html' is '/', 'about/index.html' is '/about', 'robots.txt' is '/robots.txt'. */
export function addressOf(file: string): string {
  return `/${file}`.replace(/\/index\.html$/, '') || '/';
}

/** Under /_astro/, where every name carries a hash of what the file holds. */
export const isHashed = (address: string): boolean => address.startsWith('/_astro/');
export const isPhoto = (address: string): boolean =>
  /^\/photos\/.+\.(avif|webp|jpg)$/.test(address);

/** The first built file that `pick` accepts, as an address. With none, it throws `dist/ has no <what>`. */
export function firstAddress(what: string, pick: (address: string) => boolean): string {
  const address = builtFiles().map(addressOf).find(pick);
  if (address === undefined) throw new Error(`dist/ has no ${what}`);
  return address;
}

/** Runs the Docker command line and returns what it printed, trimmed. */
export function docker(...args: string[]): string {
  // The room is for a line about every file of a site with thousands of photos.
  return execFileSync('docker', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
}
