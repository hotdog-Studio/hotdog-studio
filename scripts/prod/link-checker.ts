// linkinator, held to the bounds of link-waits.ts. Its own `retry` has none, and without `retry` it
// would ask again within seconds of a 429, whatever the site asked for.
import { LinkChecker, LinkState, type LinkResult } from 'linkinator';
import { answered, givenUp, LIMIT, MORE_TRIES, type Wait } from './link-waits';
import type { CheckedLink } from './link-report';

type Response = Parameters<LinkChecker['shouldRetryAfter']>[0];
type Crawl = Parameters<LinkChecker['crawl']>[0];

export class BoundedChecker extends LinkChecker {
  readonly #waits: Wait[] = [];
  readonly #started: Crawl[] = [];
  readonly #results: LinkResult[] = [];
  readonly #finished = new Set<string>();
  readonly #why = new Map<string, string>();
  readonly #stop = Promise.withResolvers<undefined>();

  /** Each wait is handed to `say` as it begins. */
  constructor(say: (line: string) => void) {
    super();
    this.on('link', (result) => {
      this.#results.push(result);
      this.#finished.add(result.url);
    });
    this.on('retry', ({ url, status, secondsUntilRetry }) => {
      this.#waits.push({ url, status, seconds: secondsUntilRetry });
      // A link is given up on below, before it can come here. A sitemap is not a link: linkinator
      // is by now waiting for it, and there is nothing to check without it.
      if (givenUp(this.#waits, this.#finished, false).has(url)) {
        return this.#stop.resolve(undefined);
      }
      const next = `try ${this.#waitsFor(url) + 1} of ${MORE_TRIES + 1}`;
      say(`${url} ${answered(status)}: waiting ${Math.max(0, secondsUntilRetry)} s, then ${next}`);
    });
  }

  /** Resolves when there is no more to wait for within the bounds, though linkinator still waits. */
  get stopped(): Promise<undefined> {
    return this.#stop.promise;
  }

  /** Every link checked so far, and with each that was given up on, why. */
  found({ timeIsUp }: { timeIsUp: boolean }): CheckedLink[] {
    const links: CheckedLink[] = this.#results.map(({ url, status, state, parent }) => {
      return { url, status, state, parent, why: this.#why.get(url) };
    });
    const waiting = givenUp(this.#waits, this.#finished, timeIsUp);
    const status = new Map(this.#waits.map((wait) => [wait.url, wait.status]));
    const parents = new Map(this.#started.map(({ url, parent }) => [url.href, parent]));
    for (const [url, why] of waiting) {
      const parent = parents.get(url);
      links.push({ url, status: status.get(url), state: 'BROKEN', parent, why });
    }
    if (!timeIsUp) return links;
    // Asked and not answered yet, or held back because another address of its site asked for a wait.
    for (const [url, parent] of parents) {
      if (this.#finished.has(url) || waiting.has(url)) continue;
      const why = `was still to be checked when the gate's ${LIMIT} were up`;
      links.push({ url, status: undefined, state: 'BROKEN', parent, why });
    }
    return links;
  }

  override async crawl(options: Crawl): Promise<void> {
    this.#started.push(options);
    return super.crawl(options);
  }

  /** linkinator asks this of every answer. True means that nothing more is to be made of it now. */
  override shouldRetryAfter(response: Response, options: Crawl): boolean {
    const retryAfter = response.headers['retry-after'];
    if (response.status !== 429 || !retryAfter) return false;
    const { href: url } = options.url;
    const seconds = (this['parseRetryAfter'](retryAfter) - Date.now()) / 1000;
    const next = { url, status: response.status, seconds };
    const why = givenUp([...this.#waits, next], this.#finished, false).get(url);
    if (why === undefined) return super.shouldRetryAfter(response, options);
    // Recorded here, as linkinator records a result: left to it, a link would be asked once more.
    this.#why.set(url, why);
    const result: LinkResult = {
      url,
      status: response.status,
      state: LinkState.BROKEN,
      ...(options.parent === undefined ? {} : { parent: options.parent }),
    };
    options.results.push(result);
    this.emit('link', result);
    return true;
  }

  /** The other kind of wait, after an error or no answer, counts towards the same number of tries. */
  override shouldRetryOnError(status: number, options: Crawl): boolean {
    if (this.#waitsFor(options.url.href) >= MORE_TRIES) return false;
    return super.shouldRetryOnError(status, options);
  }

  #waitsFor(url: string): number {
    return this.#waits.filter((wait) => wait.url === url).length;
  }
}
