// Loading a cartridge: the way from a card into the bar's slot, and which clicks and arrivals set it
// going. It ships to the browser, so it imports nothing.

export type Box = { left: number; top: number; width: number; height: number };
export type PlugMove = { x: number; y: number; seat: number; scale: number };

/**
 * The whole way from a card into the slot, in milliseconds. A return flight plays all of it
 * backwards.
 */
export const FLY_MS = 780;
/** How much of that a click plays: as far as just above the slot. */
export const FLY_HALF = 0.76;
/** A cartridge coming out of the slot. */
export const EJECT_MS = 340;
/** A cartridge that was not there appears, or goes again. */
export const APPEAR_MS = 180;
/** How much of the slot's width the shrunken cartridge takes. */
export const PLUG_FIT = 0.84;
/** How much of a card with no top band stays out of the slot (pixels). */
export const PLUG_OUT_PX = 22;
/**
 * How far above the slot a cartridge waits before it goes in, and how far clear of it one comes out
 * (pixels).
 */
export const PLUG_CLEAR_PX = 10;
/** The page is left this long after a click on a card at the latest, whatever became of the flight. */
export const CLICK_GIVE_UP_MS = 2500;
/** The same for a click on a link away from an entry's page. */
export const LEAVE_GIVE_UP_MS = 1200;
/**
 * A page still here this long after its address was asked for is going nowhere: the visitor stopped
 * it, or the server answered with no page.
 */
export const STAY_MS = 5000;
/** How long after the cartridge is out the link is followed. */
export const LEAVE_PAUSE_MS = 60;

/**
 * How far a card travels to sit in the slot, and how small it gets. `card` and `slot` are what the
 * eye sees (`getBoundingClientRect`). `bandShare` is the share of the cartridge's height that its top
 * band takes (0 for a card with no band). `drawn` is how large the card is drawn against how large it
 * is laid out: the lengths of the result are in the card's own measure, because a transform is drawn
 * at that size too.
 */
export function plugMove(card: Box, slot: Box, bandShare: number, drawn = 1): PlugMove {
  const scale = (slot.width * PLUG_FIT) / card.width;
  const height = card.height * scale;
  // The whole band stays above the slot's top edge, and nothing of the label under it.
  const out = bandShare > 0 ? height * bandShare : PLUG_OUT_PX;
  const sunk = height - out;
  // The flying card is scaled about the middle of its foot (`transform-origin: 50% 100%`), so x and y
  // are where that point goes.
  return {
    x: (slot.left + slot.width / 2 - (card.left + card.width / 2)) / drawn,
    y: (slot.top + sunk - (card.top + card.height)) / drawn,
    seat: (sunk + PLUG_CLEAR_PX) / drawn,
    scale,
  };
}

// How far through the whole flight the card has lifted clear of where it lay.
const LIFTED = 0.2;

// The flight as far as above the slot, which a click and the whole way both play.
function approach({ x, y, seat, scale }: PlugMove) {
  return [
    { transform: 'none', easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
    { transform: 'translateY(-12px)', easing: 'cubic-bezier(0.5, 0, 0.25, 1)' },
    { transform: `translate(${x}px, ${y - seat}px) scale(${scale})` },
  ] as const;
}

/** The whole flight, as keyframes for the Web Animations API. */
export function flightKeyframes(move: PlugMove): Keyframe[] {
  const [rest, lifted, above] = approach(move);
  const { x, y, scale } = move;
  return [
    rest,
    { ...lifted, offset: LIFTED },
    { ...above, offset: FLY_HALF, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
    { transform: `translate(${x}px, ${y}px) scale(${scale})` },
  ];
}

/** What a click plays of it: its first three keyframes, spread over the whole of a shorter animation. */
export function firstHalfKeyframes(move: PlugMove): Keyframe[] {
  const [rest, lifted, above] = approach(move);
  return [
    { ...rest, offset: 0 },
    { ...lifted, offset: LIFTED / FLY_HALF },
    { ...above, offset: 1 },
  ];
}

/**
 * A cartridge coming out of the slot. `rise` is how far its foot is below the bar's top edge, plus
 * PLUG_CLEAR_PX.
 */
export function ejectKeyframes(rise: number): Keyframe[] {
  // Negated as a number: a rise below nothing would otherwise make "--2px", which a browser drops.
  return [
    { transform: 'none', opacity: 1 },
    { transform: `translateY(${-rise}px)`, opacity: 1, offset: 0.7 },
    { transform: `translateY(${-rise - 12}px)`, opacity: 0 },
  ];
}

/** A cartridge that was not there appears; backwards, it goes again. */
export function appearKeyframes(): Keyframe[] {
  return [
    { opacity: 0, transform: 'scale(0.7)' },
    { opacity: 1, transform: 'none' },
  ];
}

/**
 * Whether a browser can fly a cartridge: start an animation, and say which an element has. One that
 * cannot keeps every click, which would otherwise be taken from it and then fail.
 */
export function canPlay(element: object): boolean {
  const { animate, getAnimations } = element as Partial<
    Record<'animate' | 'getAnimations', unknown>
  >;
  return typeof animate === 'function' && typeof getAnimations === 'function';
}

/** A click to take over: the main button, with no modifier key held. */
export function isPlainClick(
  event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>,
): boolean {
  const { button, metaKey, ctrlKey, shiftKey, altKey } = event;
  return button === 0 && !metaKey && !ctrlKey && !shiftKey && !altKey;
}

/** A page's path with no slash at its end; the home page is "/". */
export function barePath(url: string | URL, base?: string | URL): string {
  return new URL(url, base).pathname.replace(/\/+$/, '') || '/';
}

// A link's address is whatever its author wrote, and a browser hands on one it cannot read.
function read(url: string, base?: string): URL | null {
  try {
    return new URL(url, base);
  } catch {
    return null;
  }
}

// The site's pages have no file extension, so an address that ends in one is a file.
const FILE = /\.[a-z0-9]+$/i;

/** Whether following this link in this window leaves the page for another page of this site. */
export function leavesForAnotherPage(
  link: { href: string; target: string; download: boolean },
  here: string,
): boolean {
  if (link.download || (link.target !== '' && link.target !== '_self')) return false;
  const to = read(link.href, here);
  if (to === null || to.origin !== new URL(here).origin) return false;
  const path = barePath(to);
  return path !== barePath(here) && !FILE.test(path);
}

/**
 * The page that Back or Forward brought the visitor from, or null: not a traversal, nothing known of
 * it, or this same page.
 */
export function traversedFrom(
  activation: { navigationType: string; from: { url: string | null } | null } | null | undefined,
  here: string,
): URL | null {
  if (activation?.navigationType !== 'traverse' || !activation.from?.url) return null;
  const from = read(activation.from.url);
  return from !== null && barePath(from) !== barePath(here) ? from : null;
}

/**
 * The card to give a cartridge back to: the one that links to the page left, on its origin, with its
 * fragment if one does, or else by path alone.
 */
export function cardLinkingTo<T extends { href: string }>(
  cards: readonly T[],
  from: URL,
): T | undefined {
  const path = barePath(from);
  const linking = cards.filter((card) => {
    const to = read(card.href, from.href);
    return to !== null && to.origin === from.origin && barePath(to) === path;
  });
  return linking.find((card) => read(card.href, from.href)?.hash === from.hash) ?? linking[0];
}

// The history state is shared by every script of a page, so the place has a name of its own.
const KEPT = 'plugScroll';

const isObject = (state: unknown): state is object => typeof state === 'object' && state !== null;

/**
 * Where the page was scrolled to when a card was clicked, from the state kept with its history entry;
 * null if none is kept.
 */
export function keptScroll(state: unknown): number | null {
  const kept = isObject(state) && KEPT in state ? state[KEPT] : null;
  return typeof kept === 'number' && Number.isFinite(kept) ? kept : null;
}

/** The same state with no place in it, and nothing where the place was all it held. */
export function withoutKeptScroll(state: unknown): object | null {
  if (!isObject(state)) return null;
  const others = Object.entries(state).filter(([name]) => name !== KEPT);
  return others.length > 0 ? Object.fromEntries(others) : null;
}

/** The same state with the place in it, and with whatever else it held. */
export function withKeptScroll(state: unknown, scrollY: number): object {
  return { ...(isObject(state) ? state : {}), [KEPT]: scrollY };
}
