// How the container checks ask the site under test about many files (tests/container/site.ts), tried
// on a server of the test's own.
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { afterAll, describe, expect, it, vi } from 'vitest';

// Never answers `/silent`, drops the connection at `/dropped`, and answers anything else.
const server = createServer((request, response) => {
  if (request.url === '/silent') return;
  if (request.url === '/dropped') return void request.socket.destroy();
  response.end();
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
vi.stubEnv('CANDIDATE_URL', `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
// The module reads the address as it is loaded.
const { faultsOf, get } = await import('../container/site');

afterAll(() => {
  server.closeAllConnections();
  server.close();
  vi.unstubAllEnvs();
});

const itself = (file: string): string => file;

describe('faultsOf', () => {
  it('names each file that something is wrong with, in the order given, however the answers come', async () => {
    const files = ['/slow', '/right', '/quick'];
    const found = await faultsOf(files, itself, async (file) => {
      await sleep(file === '/slow' ? 30 : 0);
      return file === '/right' ? undefined : '404';
    });
    expect(found).toEqual(['/slow: 404', '/quick: 404']);
  });

  it('asks about every file, sixteen at a time', async () => {
    const files = Array.from({ length: 40 }, (_, at) => `/${at}`);
    const asked: string[] = [];
    let open = 0;
    let most = 0;
    await faultsOf(files, itself, async (file) => {
      asked.push(file);
      most = Math.max(most, ++open);
      await sleep(5);
      open -= 1;
      return undefined;
    });
    expect(asked).toEqual(files);
    expect(most).toBe(16);
  });

  it('says why a request failed, by the code of its cause or else by its message, in one line', async () => {
    const causes: Record<string, unknown> = {
      '/code': Object.assign(new Error('getaddrinfo ENOTFOUND there'), { code: 'ENOTFOUND' }),
      '/message': new Error('the certificate\n  is not to be trusted'),
      '/neither': new Error(),
      '/none': undefined,
    };
    const found = await faultsOf(Object.keys(causes), itself, (file) =>
      Promise.reject(new TypeError('fetch failed', { cause: causes[file] })),
    );
    expect(found).toEqual([
      '/code: no answer, TypeError: fetch failed (ENOTFOUND)',
      '/message: no answer, TypeError: fetch failed (the certificate is not to be trusted)',
      '/neither: no answer, TypeError: fetch failed',
      '/none: no answer, TypeError: fetch failed',
    ]);
  });

  const statusOf = async (file: string): Promise<string | undefined> => {
    const { status } = await get(file);
    return status === 200 ? undefined : `${status}`;
  };

  it('names a file whose connection was dropped', async () => {
    expect(await faultsOf(['/dropped', '/there'], itself, statusOf)).toEqual([
      expect.stringMatching(/^\/dropped: no answer, TypeError: fetch failed \([A-Z_]+\)$/),
    ]);
  });

  it('names a file whose answer never came', async () => {
    // Half a minute is too long for a test to wait. Only this file is asked for in the short time: on
    // a busy computer any other could need longer for its answer.
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    const patience = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(50));
    const found = await faultsOf(['/silent'], itself, statusOf);
    expect(patience).toHaveBeenCalledWith(30_000);
    patience.mockRestore();
    expect(found).toEqual([expect.stringMatching(/^\/silent: no answer, TimeoutError/)]);
  });
});
