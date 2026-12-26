// A port of this machine's own loopback address that leads to the candidate, for the Lighthouse
// gate where the candidate is reached by its name (see lighthouse.ts).
import { connect, createServer, type AddressInfo, type Socket } from 'node:net';

const LOOPBACK = ['127.0.0.1', 'localhost', '[::1]'];

/** True for an address of the machine itself: 127.0.0.1, localhost or [::1]. */
export function isLoopback(url: URL): boolean {
  return LOOPBACK.includes(url.hostname);
}

/** Listens on a free port of 127.0.0.1 and passes every connection on to `target`, byte for byte. */
export function forwardTo(target: URL): Promise<{ url: string; close(): void }> {
  // An IPv6 address wears brackets in a URL and none in a connection.
  const host = target.hostname.replace(/^\[|\]$/g, '');
  const port = Number(target.port || (target.protocol === 'https:' ? 443 : 80));
  const open = new Set<Socket>();
  const server = createServer((client) => {
    const onward = connect({ host, port });
    const destroyBoth = (): void => {
      client.destroy();
      onward.destroy();
    };
    for (const socket of [client, onward]) {
      open.add(socket);
      socket.once('close', () => open.delete(socket));
      socket.on('error', destroyBoth);
    }
    client.pipe(onward).pipe(client);
  });
  const close = (): void => {
    server.close();
    // A connection that was kept open would keep this program running.
    for (const socket of open) socket.destroy();
  };
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port: own } = server.address() as AddressInfo;
      resolve({ url: `http://127.0.0.1:${own}`, close });
    });
  });
}
