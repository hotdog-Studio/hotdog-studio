/*
 * The home page's card decks. CardDeck.astro's list is turned by Previous and Next, a click on a card
 * behind, the focus, a swipe and a timer, and all a turn does is give each card its new data-pos,
 * which DeckCard.astro draws: the content policy blocks inline styles (see lightbox.ts). The server
 * sends each card where it starts, so nothing moves when this runs. The decisions are in
 * lib/card-deck.ts, and this wires them to the page.
 */
import {
  deckPosition,
  swipeTurn,
  TURN_EVERY_MS,
  turnedFront,
  turnsByItself,
  type DeckState,
} from '../lib/card-deck';

function enhance(deck: HTMLElement): void {
  const list = deck.querySelector<HTMLElement>('[data-deck-cards]');
  const toggle = deck.querySelector('[data-deck-toggle]');
  const previous = deck.querySelector('[data-deck-prev]');
  const next = deck.querySelector('[data-deck-next]');
  const status = deck.querySelector('[data-deck-status]');
  // A deck of one card has no controls, and nothing to turn to.
  if (!list || !toggle || !previous || !next || !status) return;
  const cards = [...list.querySelectorAll<HTMLElement>('[data-deck-card]')];

  const state: DeckState = {
    motionAllowed: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    paused: false,
    hovered: false,
    focused: deck.contains(document.activeElement),
    inView: false,
    pageVisible: document.visibilityState === 'visible',
  };
  let front = 0;
  let timer: number | undefined;
  const turned = (by: number): number => turnedFront(front, by, cards.length);

  // Starts the wait for the next turn afresh, or ends it, as the state now says.
  const restart = (): void => {
    window.clearTimeout(timer);
    const turning = turnsByItself(state);
    deck.toggleAttribute('data-deck-turning', turning);
    if (turning) timer = window.setTimeout(() => turnTo(turned(1)), TURN_EVERY_MS);
  };
  // A change that leaves the deck turning, or leaves it still, lets the wait go on.
  const change = (changes: Partial<DeckState>): void => {
    Object.assign(state, changes);
    if (turnsByItself(state) !== deck.hasAttribute('data-deck-turning')) restart();
  };

  const turnTo = (index: number): void => {
    front = index;
    cards.forEach((card, at) => {
      card.dataset.pos = deckPosition(at, front, cards.length);
    });
    restart();
  };
  // A turn the visitor asks for is said. One by the timer is not, and nor is one that follows the
  // focus, because the focused link is read out already.
  const turnAndSay = (index: number): void => {
    turnTo(index);
    const name = cards[front]?.querySelector('a')?.textContent?.trim();
    status.textContent = `Card ${front + 1} of ${cards.length}: ${name}`;
  };

  previous.addEventListener('click', () => turnAndSay(turned(-1)));
  next.addEventListener('click', () => turnAndSay(turned(1)));
  // Play is pressed with the pointer on its button or the focus on it, either of which would hold the
  // deck still. So both count as away until the next time they come in.
  toggle.addEventListener('click', () => {
    change(state.paused ? { paused: false, hovered: false, focused: false } : { paused: true });
    toggle.textContent = state.paused ? 'Play' : 'Pause';
  });

  cards.forEach((card, index) => {
    // The scrim of a card behind takes a click, which so lands on the card itself. A click on what
    // is inside the card, such as a link that a screen reader activates, is left to follow it.
    card.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.target !== card || card.dataset.pos === '0') return;
      turnAndSay(index);
    });
    card.addEventListener('focusin', () => {
      if (card.dataset.pos !== '0') turnTo(index);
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

  deck.addEventListener('pointerenter', () => change({ hovered: true }));
  deck.addEventListener('pointerleave', () => change({ hovered: false }));
  deck.addEventListener('focusin', () => change({ focused: true }));
  // Focus that moves from one part of the deck to another has not left it.
  deck.addEventListener('focusout', (event) => {
    change({ focused: deck.contains(event.relatedTarget as Node | null) });
  });
  document.addEventListener('visibilitychange', () => {
    change({ pageVisible: document.visibilityState === 'visible' });
  });
  new IntersectionObserver(
    (entries) => {
      const latest = entries.at(-1);
      if (latest) change({ inView: latest.intersectionRatio >= 0.5 });
    },
    { threshold: 0.5 },
  ).observe(list);

  // Shows the controls, and lets the scrims take a click.
  deck.toggleAttribute('data-deck-live', true);
}

// A browser that cannot answer this keeps the plain grid (the styles ask the same), and so no
// controls are shown in it.
if (window.matchMedia('(scripting: enabled)').matches) {
  document.querySelectorAll<HTMLElement>('[data-deck]').forEach(enhance);
}
