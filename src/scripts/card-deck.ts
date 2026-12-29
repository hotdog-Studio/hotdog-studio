/*
 * The home page's card decks. CardDeck.astro's list is turned by a click on a card behind, the focus,
 * the arrow keys and a swipe. By itself a deck turns once, when the page first comes to its shelf
 * (the `shelfchange` of scripts/shelves.ts). All a turn does is give each card and its backdrop their
 * new data-pos, which styles/deck.css draws: the content policy blocks inline styles (see
 * lightbox.ts). The server sends each where it starts, so nothing moves when this runs. The decisions
 * are in lib/card-deck.ts, and this wires them to the page.
 */
import {
  arrowTurn,
  cardSpins,
  deckPosition,
  SHELF_TURN_MS,
  swipeTurn,
  turnedFront,
  type DeckPosition,
} from '../lib/card-deck';
import type { ShelfChange } from '../lib/shelves';

// Turns over the card in front. The size is read first so that the browser works out the styles of
// the page as it was sent: the turn is then drawn from there.
function goLive(deck: HTMLElement): void {
  void deck.offsetWidth;
  deck.toggleAttribute('data-deck-live', true);
}

// A browser scrolls to what takes the focus where that is at the time, and the card of what now has
// it may be on its way to the front, which can carry it behind the bar at the foot of the window. So
// once the card has come to rest the page is scrolled to it again, by no more than it needs.
async function keepInSight(card: HTMLElement, focused: Element): Promise<void> {
  const moving = card.getAnimations({ subtree: true });
  if (moving.length === 0) return;
  // A move that another turn cuts short is over too.
  await Promise.allSettled(moving.map((animation) => animation.finished));
  // Where the page moves a shelf at a time, scripts/shelves.ts moves it for the focus, to where all
  // of the shelf is in view. A second move would cut across that one.
  if (document.documentElement.hasAttribute('data-paged')) return;
  if (document.activeElement === focused) focused.scrollIntoView({ block: 'nearest' });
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

  const turnTo = (index: number): void => {
    front = index;
    cards.forEach((card, at) => {
      const before = card.dataset.pos as DeckPosition;
      const position = deckPosition(at, front, cards.length);
      // A card that crosses the deck has its turn-over given no time (styles/deck.css).
      card.toggleAttribute('data-deck-jump', cardSpins(before, position));
      card.dataset.pos = position;
      const backdrop = backdrops[at];
      if (backdrop) backdrop.dataset.pos = position;
    });
  };
  // The one turn a deck makes by itself. It comes a moment after its shelf has become the one the
  // page is on and is wholly in view, and not again until the page has been on another shelf. A deck
  // under the pointer or holding the focus is left as it is, and so is one the visitor has turned.
  // Nothing says it.
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let due: number | undefined;
  let spent = false;
  const stopWaiting = (): void => {
    window.clearTimeout(due);
    due = undefined;
  };
  const spend = (): void => {
    stopWaiting();
    spent = true;
  };
  const turnOnce = (): void => {
    spend();
    // A light of the rail gives the shelf itself the focus, and that is nobody at the deck.
    const held = document.activeElement;
    const busy = deck.matches(':hover') || (held !== deck && deck.contains(held));
    if (!busy && !reduced.matches) turnTo(turned(1));
  };
  document.addEventListener('shelfchange', (event) => {
    const { shelf, whole } = (event as CustomEvent<ShelfChange>).detail;
    if (shelf !== deck) spent = false;
    if (shelf !== deck || !whole) stopWaiting();
    else if (!spent) due ??= window.setTimeout(turnOnce, SHELF_TURN_MS);
  });

  // A turn made by a click or a swipe is said. One that follows the focus is not, because the focused
  // link is read out already.
  const turnAndSay = (index: number): void => {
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
    links[turnedFront(at, by, cards.length)]?.focus();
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
      if (card.dataset.pos !== '0') {
        spend();
        turnTo(index);
      }
      void keepInSight(card, event.target as Element);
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
