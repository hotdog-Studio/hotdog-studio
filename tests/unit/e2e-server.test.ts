import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { afterEach, describe, expect, it } from 'vitest';
import { answers, waitUntilAnswering } from '../../scripts/e2e/server';

const listening = new Set<Server>();

function replying(status: number): Server {
  return createServer((_request, response) => response.writeHead(status).end());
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
