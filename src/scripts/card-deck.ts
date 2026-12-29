/*
 * The home page's card decks. CardDeck.astro's list is turned by a click on a card behind, the focus,
 * the arrow keys and a swipe. By itself a deck turns once, when the page first comes to its shelf
 * (the `shelfchange` of scripts/shelves.ts). While one of its cartridges is on its way to the slot or
 * back from it (the `plug:start` and `plug:end` of scripts/plug-in.ts) nothing turns it. All a turn
 * does is give each card and its backdrop their
 * new data-pos, which styles/deck.css draws: the content policy blocks inline styles (see
 * lightbox.ts). The server sends each where it starts, so nothing moves when this runs. The decisions
 * are in lib/card-deck.ts, and this wires them to the page.
 */
import {
  arrowTurn,
  cardJumps,
  deckPosition,
  makesItsTurn,
  oneTurnOnShelf,
  SHELF_TURN_MS,
  swipeTurn,
  turnedFront,
  type DeckPosition,
  type OneTurn,
} from '../lib/card-deck';
import type { ShelfChange } from '../lib/shelves';

// Turns over the card in front. The size is read first so that the browser works out the styles of
// the page as it was sent: the turn is then drawn from there.
function goLive(deck: HTMLElement): void {
  void deck.offsetWidth;
  deck.toggleAttribute('data-deck-live', true);
}

// Whether a card's cartridge is still on its way to the side that the card's position gives it.
function stillTurning(card: HTMLElement): boolean {
  const moving = card.querySelector('.cart')?.getAnimations() ?? [];
  return moving.some(
    (animation) => animation instanceof CSSTransition && animation.transitionProperty === 'rotate',
  );
}

// A browser scrolls to what takes the focus where that is at the time, and the card of what now has
// it may be on its way to the front, which can carry it behind the bar at the foot of the window. So
// once the card has come to rest the page is scrolled to it again, by no more than it needs.
async function keepInSight(
  card: HTMLElement,
  focused: Element,
  held: () => boolean,
): Promise<void> {
  const moving = card.getAnimations({ subtree: true });
  if (moving.length === 0) return;
  // A move that another turn cuts short is over too.
  await Promise.allSettled(moving.map((animation) => animation.finished));
  // Where the page moves a shelf at a time, scripts/shelves.ts moves it for the focus, to where all
  // of the shelf is in view. A second move would cut across that one.
  const page = document.documentElement;
  if (page.hasAttribute('data-paged')) return;
  // Nothing may move the page while a cartridge is on its way.
  if (held() || document.activeElement !== focused) return;
  // Where a finger moves the page it snaps, which could undo a scroll by no more than the link needs:
  // that script knows where the page can rest.
  if (page.hasAttribute('data-swiped')) {
    focused.dispatchEvent(new CustomEvent('deck:rest', { bubbles: true }));
  } else focused.scrollIntoView({ block: 'nearest' });
}

function enhance(deck: HTMLElement): void {
  const list = deck.querySelector<HTMLElement>('[data-deck-cards]');
  const status = deck.querySelector('[data-deck-status]');
  // A deck of one card has no status, and nothing to turn to: its card only turns over.
  if (!list || !status) {
    goLive(deck);
    return;
  }
  const cards = [...list.querySelectorAll<HTMLElement>('[data-deck-card]')];
  const links = cards.map((card) => card.querySelector('a'));
  const backdrops = [...deck.querySelectorAll<HTMLElement>('.deck-backdrop')];

  let front = 0;
  const turned = (by: number): number => turnedFront(front, by, cards.length);
  // A cartridge of this deck is on its way to or from the slot.
  let plugging = false;

  const turnTo = (index: number): void => {
    front = index;
    // All are asked first: an answer works out the page's styles, which should be those from before
    // the turn.
    const turning = cards.map(stillTurning);
    cards.forEach((card, at) => {
      const before = card.dataset.pos as DeckPosition;
      const position = deckPosition(at, front, cards.length);
      // A card that must not turn over on its way has the turn given no time (styles/deck.css).
      card.toggleAttribute('data-deck-jump', cardJumps(before, position, turning[at] === true));
      card.dataset.pos = position;
      const backdrop = backdrops[at];
      if (backdrop) backdrop.dataset.pos = position;
    });
  };
  // The one turn a deck makes by itself. It comes a moment after its shelf has become the one the
  // page is on and is wholly in view. Nothing says it.
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let turn: OneTurn = 'ready';
  let due: number | undefined;
  const stopWaiting = (): void => {
    window.clearTimeout(due);
    due = undefined;
  };
  const spend = (): void => {
    stopWaiting();
    turn = 'spent';
  };
  const turnOnce = (): void => {
    spend();
    // A light of the rail gives the shelf itself the focus, and that is nobody at the deck.
    const held = document.activeElement;
    const nobodyAtIt = makesItsTurn({
      hovered: deck.matches(':hover'),
      holdsFocus: held !== deck && deck.contains(held),
      reducedMotion: reduced.matches,
    });
    if (nobodyAtIt) turnTo(turned(1));
  };
  document.addEventListener('shelfchange', (event) => {
    const { shelf, whole } = (event as CustomEvent<ShelfChange>).detail;
    turn = oneTurnOnShelf(turn, { own: shelf === deck, whole });
    if (turn !== 'waiting') stopWaiting();
    else due ??= window.setTimeout(turnOnce, SHELF_TURN_MS);
  });

  // The card a cartridge goes from or comes home to is in front, at once and with no turn to watch.
  // The visitor was at that card, so the deck makes no turn by itself until the page has been on
  // another shelf.
  deck.addEventListener('plug:start', (event) => {
    plugging = true;
    spend();
    const at = cards.indexOf(event.target as HTMLElement);
    if (at >= 0 && at !== front) turnTo(at);
    const { arriving } = (event as CustomEvent<{ arriving: boolean }>).detail;
    if (!arriving) return;
    for (const animation of deck.getAnimations({ subtree: true })) {
      if (animation.timeline === document.timeline) animation.finish();
    }
  });
  deck.addEventListener('plug:end', () => {
    plugging = false;
  });

  // A turn made by a click or a swipe is said. One that follows the focus is not, because the focused
  // link is read out already.
  const turnAndSay = (index: number): void => {
    if (plugging) return;
    spend();
    turnTo(index);
    const name = links[front]?.textContent?.trim();
    status.textContent = `Card ${front + 1} of ${cards.length}: ${name}`;
  };

  // On a card's link the arrows move the focus, round both ends, and the deck follows it.
  list.addEventListener('keydown', (event) => {
    const at = links.indexOf(event.target as HTMLAnchorElement);
    const by = arrowTurn(event);
    if (at < 0 || by === 0) return;
    event.preventDefault();
    if (!plugging) links[turnedFront(at, by, cards.length)]?.focus();
  });

  cards.forEach((card, index) => {
    // A card's link covers it. A click made with a pointer on a card behind brings the card to the
    // front and goes no further. One with a detail of 0 is a screen reader's or a script's
    // activation of the link, and is left to follow it.
    card.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.detail === 0 || card.dataset.pos === '0') return;
      event.preventDefault();
      turnAndSay(index);
    });
    // The press of that click must not give the link the focus: the focus turns to the card, and the
    // click would then be one on the front card, and would follow the link.
    card.addEventListener('mousedown', (event) => {
      if (card.dataset.pos !== '0') event.preventDefault();
    });
    card.addEventListener('focusin', (event) => {
      if (card.dataset.pos !== '0' && !plugging) {
        spend();
        turnTo(index);
      }
      // Only focus that shows: a press of the mouse or a finger on the link of the card in front gives
      // it the focus too, before the click is made, and the page must not move under the pointer.
      const focused = event.target as Element;
      if (focused.matches(':focus-visible')) void keepInSight(card, focused, () => plugging);
    });
  });

  // Where a touch or a pen came down, until it is lifted or the browser takes the drag over.
  let touch: { id: number; x: number; y: number } | undefined;
  let swiped = false;
  list.addEventListener('pointerdown', (event) => {
    swiped = false;
    if (!event.isPrimary || (event.pointerType !== 'touch' && event.pointerType !== 'pen')) return;
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  list.addEventListener('pointerup', (event) => {
    if (touch?.id !== event.pointerId) return;
    const by = swipeTurn(event.clientX - touch.x, event.clientY - touch.y);
    touch = undefined;
    if (by === 0) return;
    swiped = true;
    turnAndSay(turned(by));
  });
  list.addEventListener('pointercancel', () => {
    touch = undefined;
  });
  // The click a browser may make of a swipe would follow a link, or turn to a card. It is stopped on
  // its way down, before the card hears it. A click made with a key has a detail of 0, so it is
  // never that one.
  list.addEventListener(
    'click',
    (event) => {
      if (swiped && event.detail > 0) event.preventDefault();
      swiped = false;
    },
    { capture: true },
  );

  goLive(deck);
}

// A browser that cannot answer this keeps the plain grid (the styles ask the same), and so turns
// nothing over.
if (window.matchMedia('(scripting: enabled)').matches) {
  document.querySelectorAll<HTMLElement>('[data-deck]').forEach(enhance);
}
