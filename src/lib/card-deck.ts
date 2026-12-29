// The home page's card decks: where each card sits, and what turns a deck. The script
// (src/scripts/card-deck.ts) only wires these to the page, and the stylesheet draws each position.
// It ships to the browser, so it imports nothing.

export type DeckPosition = '0' | '1' | '-1' | '2' | '-2' | 'out';

/**
 * How long after its shelf has become the one the page is on, and is wholly in view, a deck makes
 * the one turn it makes by itself (ms).
 */
export const SHELF_TURN_MS = 900;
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

// How far round src/styles/deck.css turns a cartridge in each position, in whole turns: left of the
// front it counts as a whole turn round already, so that each one rolls over towards the middle.
const TURNED: Record<DeckPosition, number> = {
  '-2': 1,
  '-1': 1,
  '0': 0.5,
  '1': 0,
  '2': 0,
  out: 0,
};

/**
 * Whether a cartridge that goes from `before` to `after` would turn through a whole turn on its way,
 * showing its A side mirrored. The two ends look the same, so it must not turn at all.
 */
export function cardSpins(before: DeckPosition, after: DeckPosition): boolean {
  return Math.abs(TURNED[before] - TURNED[after]) === 1;
}

/**
 * The one turn a deck makes by itself: it may still make it, it is waiting for its moment, or it has
 * had it. A turn the visitor makes, and a cartridge on its way to or from the slot, spend it too.
 */
export type OneTurn = 'ready' | 'waiting' | 'spent';

/**
 * Where that stands once the page has said which shelf it is on (`shelfchange`): the deck waits while
 * its own shelf is that one and wholly in view, and one that has had its turn may have it again only
 * after the page has been on another shelf.
 */
export function oneTurnOnShelf(turn: OneTurn, page: { own: boolean; whole: boolean }): OneTurn {
  if (!page.own) return 'ready';
  if (turn === 'spent') return 'spent';
  return page.whole ? 'waiting' : 'ready';
}

/**
 * Whether the deck turns when its moment comes: not under the pointer, not while it holds the focus,
 * and not where reduced motion is wanted.
 */
export function makesItsTurn(deck: {
  hovered: boolean;
  holdsFocus: boolean;
  reducedMotion: boolean;
}): boolean {
  return !deck.hovered && !deck.holdsFocus && !deck.reducedMotion;
}

/**
 * Whether a cartridge is put on its new side at once, turn and faces, and not turned over to it: when
 * it would turn right round (cardSpins), and when it is still `turning` over to the side of `before`
 * and `after` has another. A turn cut short so could take it nearly the whole way round, and would
 * change its faces at a time that is no longer when it passes the quarter. Where `after` has the same
 * angle the turn that runs goes on to the same end, and is left to it.
 */
export function cardJumps(before: DeckPosition, after: DeckPosition, turning: boolean): boolean {
  return cardSpins(before, after) || (turning && TURNED[before] !== TURNED[after]);
}

/** Which way a finished touch drag turns the deck: 1 (next) for a drag to the left, -1 for one to the right, 0 for none. */
export function swipeTurn(dx: number, dy: number): -1 | 0 | 1 {
  const across = Math.abs(dx);
  if (across < SWIPE_MIN_PX || across <= Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

export type KeyPress = {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
};

/**
 * Which way a key moves the focus from a card's link: 1 (next) for the right arrow, -1 for the left,
 * 0 for any other key and for an arrow with a modifier held, which is the browser's own.
 */
export function arrowTurn({ key, ctrlKey, altKey, metaKey, shiftKey }: KeyPress): -1 | 0 | 1 {
  if (ctrlKey || altKey || metaKey || shiftKey) return 0;
  if (key === 'ArrowRight') return 1;
  return key === 'ArrowLeft' ? -1 : 0;
}
