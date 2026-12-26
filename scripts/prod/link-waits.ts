// How long the link gate waits for an address that asks it to come back later, and which addresses
// it gives up on. Left to itself, linkinator waits for every 429 that says when to ask again, as
// often and as long as the site asks (spec §8.6 says "with 2 retries").

/** How often an address that did not answer well is asked again. */
export const MORE_TRIES = 2;
/** The longest wait that the gate waits for, in seconds. */
export const LONGEST_WAIT_S = 60;
/** The time in which the whole stage ends, in seconds from its start. */
export const STAGE_LIMIT_S = 5 * 60;
/** The same, in words. */
export const LIMIT = `${STAGE_LIMIT_S / 60} minutes`;

/** One time that an address was to be asked again later. */
export interface Wait {
  readonly url: string;
  readonly status: number; // 0 for a request that no server answered
  readonly seconds: number;
}

/** What an address answered, in the words of the gate's lines. */
export const answered = (status: number | undefined): string =>
  status ? `answered ${status}` : 'did not answer';

/**
 * The addresses that the gate gives up on, each with why, given every wait so far, the last one
 * included, and the addresses that have a result.
 */
export function givenUp(
  waits: readonly Wait[],
  finished: ReadonlySet<string>,
  timeIsUp: boolean,
): Map<string, string> {
  const given = new Map<string, string>();
  for (const [url, asked] of Map.groupBy(waits, (wait) => wait.url)) {
    const last = asked.at(-1);
    if (last === undefined || finished.has(url)) continue;
    const what = answered(last.status);
    if (asked.length > MORE_TRIES) {
      given.set(url, `still ${what} at try ${asked.length} of ${MORE_TRIES + 1}`);
    } else if (last.seconds > LONGEST_WAIT_S) {
      given.set(
        url,
        `${what} and asked for a wait of ${Math.ceil(last.seconds)} s, and the gate waits ${LONGEST_WAIT_S} s at most`,
      );
    } else if (timeIsUp) {
      given.set(url, `${what}, and was still waited for when the gate's ${LIMIT} were up`);
    }
  }
  return given;
}
