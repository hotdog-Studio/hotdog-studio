// The home page's card decks: where each card sits, and when a deck turns. The script
// (src/scripts/card-deck.ts) only wires these to the page, and the stylesheet draws each position.
// It ships to the browser, so it imports nothing.

export type DeckPosition = '0' | '1' | '-1' | '2' | '-2' | 'out';

/** How long a deck waits before it turns by itself. */
export const TURN_EVERY_MS = 6000;
/** How far across a touch must travel to count as a swipe. */
export const SWIPE_MIN_PX = 40;

// `index` brought into 0 to count - 1: a deck goes round.
const wrapped = (index: number, count: number): number => ((index % count) + count) % count;

/** Where the card at `index` sits while the card at `front` is in front, in a deck of `count`. */
export function deckPosition(index: number, front: number, count: number): DeckPosition {
  let distance = wrapped(index - front, count);
  // The shorter way round. The card opposite the front one, in an even count, stays to the right.
  if (distance > count / 2) distance -= count;
  return Math.abs(distance) > 2 ? 'out' : (String(distance) as DeckPosition);
}

/** The index in front after a turn of `by` cards. Negative turns back. It wraps at both ends. */
export function turnedFront(front: number, by: number, count: number): number {
  return wrapped(front + by, count);
}

export type DeckState = {
  motionAllowed: boolean;
  paused: boolean;
  hovered: boolean;
  focused: boolean;
  inView: boolean;
  pageVisible: boolean;
};

/** Whether a deck in this state turns by itself. */
export function turnsByItself(state: DeckState): boolean {
  const { motionAllowed, paused, hovered, focused, inView, pageVisible } = state;
  return motionAllowed && inView && pageVisible && !paused && !hovered && !focused;
}

/** Which way a finished touch drag turns the deck: 1 (next) for a drag to the left, -1 for one to the right, 0 for none. */
export function swipeTurn(dx: number, dy: number): -1 | 0 | 1 {
  const across = Math.abs(dx);
  if (across < SWIPE_MIN_PX || across <= Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}
