import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { answers, serves, SITE_URL, waitUntilAnswering } from '../../scripts/e2e/server';

const listening = new Set<Server>();

function replying(status: number, body = ''): Server {
  return createServer((_request, response) => response.writeHead(status).end(body));
}

/** Starts the server, on any port unless one is given, and returns its URL. */
async function listen(server: Server, port = 0): Promise<string> {
  await new Promise<void>((resolve) => server.listen(port, resolve));
  listening.add(server);
  return `http://localhost:${(server.address() as AddressInfo).port}`;
}

async function close(server: Server): Promise<void> {
  listening.delete(server);
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}

/** The URL of a port that a server has just closed. */
async function freeUrl(): Promise<string> {
  const server = replying(200);
  const url = await listen(server);
  await close(server);
  return url;
}

afterEach(async () => {
  await Promise.all([...listening].map(close));
});

describe('answers', () => {
  it('answers() is true for a server that replies, whatever the status', async () => {
    expect(await answers(await listen(replying(404)))).toBe(true);
  });

  it('answers() is false when nothing listens', async () => {
    expect(await answers(await freeUrl())).toBe(false);
  });
});

describe('waitUntilAnswering', () => {
  it('waitUntilAnswering() resolves once the server is up', async () => {
    const late = await freeUrl();
    const waiting = waitUntilAnswering(late, 5000);
    await sleep(300);
    await listen(replying(200), Number(new URL(late).port));
    await expect(waiting).resolves.toBeUndefined();
  });

  it('waitUntilAnswering() rejects, naming the URL, when nothing answers in time', async () => {
    const free = await freeUrl();
    await expect(waitUntilAnswering(free, 600)).rejects.toThrow(free);
  });
});

describe('serves', () => {
  const page = '<!doctype html><title>Thomas Southcott</title>\n';
  let dir: string;
  let file: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'e2e-server-'));
    file = join(dir, 'index.html');
    writeFileSync(file, page);
  });
  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('serves() is true for a server that replies with the bytes of the file', async () => {
    expect(await serves(await listen(replying(200, page)), file)).toBe(true);
  });

  it('serves() is false for a server that replies with other bytes', async () => {
    // One byte short of the file: nothing less than the whole of it will do.
    expect(await serves(await listen(replying(200, page.trimEnd())), file)).toBe(false);
  });

  it('serves() is false when nothing listens', async () => {
    expect(await serves(await freeUrl(), file)).toBe(false);
  });

  it('serves() is false when the file cannot be read', async () => {
    expect(await serves(await listen(replying(200)), join(dir, 'missing.html'))).toBe(false);
  });
});

it('the suite asks an address and never a name, which a container resolves one way and a server listens on another', () => {
  expect(SITE_URL).toBe('http://127.0.0.1:4321');
});

it('the preview server is loaded with what leaves a websocket handshake unanswered, and answers everything else', async () => {
  // A server as Astro's preview is: whatever it is asked and does not have, it answers with 404.
  const program =
    "require('node:http').createServer((q, r) => r.writeHead(404).end())" +
    ".listen(0, '127.0.0.1', function () { console.log(this.address().port); });";
  const server = spawn(
    process.execPath,
    ['--import', './scripts/e2e/hold-handshakes.mjs', '-e', program],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const gone = once(server, 'exit');
  try {
    const port = Number(String((await once(server.stdout, 'data'))[0]));
    const handshake = connect(port, '127.0.0.1');
    handshake.on('error', () => {});
    let reply = '';
    let closed = false;
    handshake.on('data', (data) => (reply += String(data)));
    handshake.on('close', () => (closed = true));
    handshake.write(
      'GET / HTTP/1.1\r\nHost: preview\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n',
    );
    await sleep(500);
    expect([reply, closed]).toEqual(['', false]);
    expect((await fetch(`http://127.0.0.1:${port}/`)).status).toBe(404);
    handshake.destroy();
  } finally {
    server.kill();
    await gone;
  }
});
