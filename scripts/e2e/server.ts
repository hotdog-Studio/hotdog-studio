// The server the suite tests: `astro preview` of the fixture build, and nothing else.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

export const SITE_URL = 'http://localhost:4321';

const PORT = new URL(SITE_URL).port;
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

export async function waitUntilAnswering(url: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (let left = timeoutMs; left > 0; left = deadline - Date.now()) {
    if (await replies(url, Math.min(left, REQUEST_TIMEOUT_MS))) return;
    await sleep(POLL_MS);
  }
  throw new Error(`Nothing answered on ${url} within ${timeoutMs / 1000} s`);
}

export async function startPreview(): Promise<{ stop(): Promise<void> }> {
  if (!existsSync('dist-fixtures/index.html')) {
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
    ['node_modules/astro/bin/astro.mjs', 'preview', '--port', PORT, '--ignore-lock'],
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
  } catch (error) {
    await stop();
    throw error;
  }
  return { stop };
}
