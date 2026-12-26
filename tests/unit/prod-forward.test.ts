import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { forwardTo, isLoopback } from '../../scripts/prod/forward';

describe('isLoopback', () => {
  it.each([
    ['http://127.0.0.1:8088', true],
    ['http://localhost:8088', true],
    ['http://[::1]:8088', true],
    ['http://hotdog-studio-candidate-1a2b3c4d:8080', false],
    ['https://hotdog.studio', false],
  ])('%s: %s', (address, expected) => {
    expect(isLoopback(new URL(address))).toBe(expected);
  });
});

describe('forwardTo', () => {
  it('answers on a port of its own on 127.0.0.1 with what the target answers', async () => {
    const target = createServer((request, response) => response.end(`asked for ${request.url}`));
    await new Promise<void>((resolve) => target.listen(0, '127.0.0.1', resolve));
    const { port } = target.address() as AddressInfo;
    const forward = await forwardTo(new URL(`http://127.0.0.1:${port}`));
    try {
      expect(forward.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
      expect(forward.url).not.toBe(`http://127.0.0.1:${port}`);
      const answer = await fetch(`${forward.url}/about`, { headers: { connection: 'close' } });
      expect(await answer.text()).toBe('asked for /about');
    } finally {
      forward.close();
      target.close();
      target.closeAllConnections();
    }
  });
});
