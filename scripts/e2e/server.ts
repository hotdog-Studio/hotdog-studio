// The server the suite tests: `astro preview` of the fixture build, and nothing else.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

export const SITE_URL = 'http://127.0.0.1:4321';

const HOST = new URL(SITE_URL).hostname;
const PORT = new URL(SITE_URL).port;
const BUILT_HOME_PAGE = 'dist-fixtures/index.html';
/** How long one request may take. Windows takes about two seconds to refuse a local connection. */
const REQUEST_TIMEOUT_MS = 5000;
const POLL_MS = 100;
const START_TIMEOUT_MS = 30_000;

async function replies(url: string, timeoutMs: number): Promise<boolean> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    await response.body?.cancel();
    return true;
  } catch {
    return false;
  }
}

export function answers(url: string): Promise<boolean> {
  return replies(url, REQUEST_TIMEOUT_MS);
}

/** Whether what is served at `url` is, byte for byte, the content of `file`. */
export async function serves(url: string, file: string): Promise<boolean> {
  try {
    const expected = await readFile(file);
    const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    return expected.equals(Buffer.from(await response.arrayBuffer()));
  } catch {
    return false;
  }
}

export async function waitUntilAnswering(url: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (let left = timeoutMs; left > 0; left = deadline - Date.now()) {
    if (await replies(url, Math.min(left, REQUEST_TIMEOUT_MS))) return;
    await sleep(POLL_MS);
  }
  throw new Error(`Nothing answered on ${url} within ${timeoutMs / 1000} s`);
}

export async function startPreview(): Promise<{ stop(): Promise<void> }> {
  if (!existsSync(BUILT_HOME_PAGE)) {
    throw new Error('Run `npm run build:fixtures` first');
  }
  if (await answers(SITE_URL)) {
    throw new Error(
      `Something already answers on ${SITE_URL}. Stop it first: this suite must only ever test the fixture build`,
    );
  }

  // Node itself, with no shell or npm in between: on Windows, kill() ends only the process it
  // started, and a wrapper would leave the server holding the port.
  const server = spawn(
    process.execPath,
    [
      '--import',
      './scripts/e2e/hold-handshakes.mjs',
      'node_modules/astro/bin/astro.mjs',
      'preview',
      '--host',
      HOST,
      '--port',
      PORT,
      '--ignore-lock',
    ],
    { env: { ...process.env, SITE_MODE: 'fixtures' }, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  const exited = new Promise<number | null>((resolve) => server.once('exit', resolve));
  const stop = async () => {
    server.kill();
    await exited;
  };

  try {
    await Promise.race([
      waitUntilAnswering(SITE_URL, START_TIMEOUT_MS),
      exited.then((code) => {
        throw new Error(`The preview server exited with code ${code} before it answered`);
      }),
    ]);
    // The reply need not be from the process just started. A server too slow for the check above,
    // or one that has taken the port since, keeps it: Astro's preview then moves to another port
    // rather than exit. So ask whether what answers is the thing to be tested.
    if (!(await serves(`${SITE_URL}/`, BUILT_HOME_PAGE))) {
      throw new Error(
        `What answers on ${SITE_URL} is not the fixture build: something else has the port. Stop it first`,
      );
    }
  } catch (error) {
    await stop();
    throw error;
  }
  return { stop };
}
