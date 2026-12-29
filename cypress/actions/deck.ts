// What a visitor does with a card deck of the home page.
import * as deckPage from '../pages/deck';
import type { DeckName } from '../pages/deck';
import { watchNextClick, watchNextKey } from '../support/click-default';

/**
 * The home page as it would be sent with one card in its first deck. The others, their backdrops and
 * the status are taken out once the page is read, which is before its script runs.
 */
export function visitWithOneProduct(): void {
  cy.visit('/', {
    onBeforeLoad: (page) => {
      const cut = (): void => {
        const deck = page.document.querySelector('[data-deck]');
        const spare =
          deck?.querySelectorAll(
            '[data-deck-card] ~ [data-deck-card], .deck-backdrop ~ .deck-backdrop, [data-deck-status]',
          ) ?? [];
        for (const element of spare) element.remove();
      };
      page.document.addEventListener('readystatechange', cut, { once: true });
    },
  });
}

/** The home page with the side projects' seven cards laid out as a fan, and not as a pile. */
export function visitWithTheSideProjectsAsAFan(): void {
  cy.visit('/', {
    onBeforeLoad: (page) => {
      const unpile = (): void => {
        page.document.querySelector('.deck--pile')?.classList.remove('deck--pile');
      };
      page.document.addEventListener('readystatechange', unpile, { once: true });
    },
  });
}

export function clickCard(deck: DeckName, card: string): void {
  deckPage.card(deck, card).click();
}

/** A click with the pointer on what shows of a card behind the front one. */
export function clickCardBehind(deck: DeckName, card: string): void {
  scrollTo(deck);
  deckPage.showingPoint(deck, card).then(({ x, y }) => {
    deckPage.card(deck, card).click(x, y, { scrollBehavior: false });
  });
}

/** A click on a card's link as a screen reader or a script makes it: with a detail of 0. */
export function activateLink(deck: DeckName, card: string): void {
  deckPage
    .link(deck, card)
    .its(0)
    .then((target: HTMLElement) => {
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
    });
}

export function focusCard(deck: DeckName, card: string): void {
  deckPage.link(deck, card).focus();
}

export function scrollTo(deck: DeckName): void {
  deckPage.list(deck).scrollIntoView();
}

/**
 * A key pressed down on an element, with what is held. The event is made by the test, so it moves
 * nothing by itself, and every browser can be sent it.
 */
export function pressArrow(
  target: Cypress.Chainable<JQuery<HTMLElement>>,
  key: 'ArrowLeft' | 'ArrowRight',
  held: { ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean; shiftKey?: boolean } = {},
): void {
  target.then(($element) => {
    watchNextKey();
    cy.wrap($element, { log: false }).trigger('keydown', {
      key,
      ...held,
      eventConstructor: 'KeyboardEvent',
      scrollBehavior: false,
    });
  });
}

/** A drag from the card's title, `by` pixels, taken over by the browser part way if it is told. */
export function drag(
  deck: DeckName,
  card: string,
  by: { x: number; y?: number },
  { pointerType = 'touch', takenOver = false } = {},
): void {
  const pointer = {
    eventConstructor: 'PointerEvent',
    pointerType,
    pointerId: 7,
    isPrimary: true,
    scrollBehavior: false as const,
  };
  const from = { clientX: 300, clientY: 300 };
  const to = { clientX: from.clientX + by.x, clientY: from.clientY + (by.y ?? 0) };
  scrollTo(deck);
  deckPage.link(deck, card).trigger('pointerdown', { ...pointer, ...from });
  if (takenOver) deckPage.link(deck, card).trigger('pointercancel', { ...pointer, ...from });
  deckPage.link(deck, card).trigger('pointerup', { ...pointer, ...to });
}

// The click a browser makes of a tap, sent to the element itself: after a drag the card may be
// covered, where Cypress would not click it.
function tap(element: Cypress.Chainable<JQuery<HTMLElement>>): void {
  watchNextClick();
  element.its(0).then((target: HTMLElement) => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
  });
}

export function tapLink(deck: DeckName, card: string): void {
  tap(deckPage.link(deck, card));
}

export function tapCard(deck: DeckName, card: string): void {
  tap(deckPage.card(deck, card));
}

// A swipe that begins on the front card.
function swipe(deck: DeckName, x: number): void {
  deckPage.frontName(deck).then((front) => drag(deck, front, { x }));
}

/** A swipe to the left, which turns the deck on. */
export function swipeOn(deck: DeckName): void {
  swipe(deck, -120);
}

/** A swipe to the right, which turns it back. */
export function swipeBack(deck: DeckName): void {
  swipe(deck, 120);
}

// What a deck has on its way by the clock. The stage of its shelf also grows and fades with the
// scrolling, which has no moment to be put at.
function onTheClock(section: Element): Animation[] {
  return section
    .getAnimations({ subtree: true })
    .filter((animation) => animation.timeline === section.ownerDocument.timeline);
}

/**
 * The home page with each deck's first turn by itself held where it starts: what the card in front
 * has on its way as the deck goes live. The rest is brought to its end: in Chrome and Firefox the
 * cards at the sides are on their way at load too, from values the stylesheet does not give them,
 * which is no turn of the deck.
 */
export function visitHoldingTheFirstTurn(): void {
  cy.visit('/', {
    onBeforeLoad: (page) => {
      new (page as Window & typeof globalThis).MutationObserver((changes) => {
        for (const { target } of changes) {
          for (const animation of onTheClock(target as Element)) {
            if (deckPage.movesTheFrontCard(animation)) animation.pause();
            else animation.finish();
          }
        }
      }).observe(page.document, { subtree: true, attributeFilter: ['data-deck-live'] });
    },
  });
}

/**
 * From the next click on, every transition that a deck has on its way is held where it starts, to be
 * looked at: heard after the deck's own script has, in the same turn of the browser.
 */
export function holdTurnOversAtTheNextClick(deck: DeckName): void {
  deckPage.deck(deck).then(($deck) => {
    const section = $deck[0];
    if (!section) throw new Error(`There is no deck ${deck}`);
    section.ownerDocument.addEventListener(
      'click',
      () => {
        for (const animation of onTheClock(section)) animation.pause();
      },
      { once: true },
    );
  });
}

/** Puts everything that the deck has on its way this many milliseconds along. */
export function showTheTurnAt(deck: DeckName, milliseconds: number): void {
  deckPage.deck(deck).then(($deck) => {
    for (const animation of $deck[0] ? onTheClock($deck[0]) : []) {
      animation.currentTime = milliseconds;
    }
  });
}

/** Brings everything that the deck has on its way to its end. */
export function endTheTurn(deck: DeckName): void {
  deckPage.deck(deck).then(($deck) => {
    for (const animation of $deck[0] ? onTheClock($deck[0]) : []) animation.finish();
  });
}

/** Gives a card's description far more words than its box's shape has room for. */
export function lengthenDescription(deck: DeckName, card: string): void {
  deckPage.card(deck, card).then(($card) => {
    const summary = $card[0]?.querySelector('.summary');
    if (!summary) throw new Error(`The card ${card} has no description`);
    summary.textContent = `${summary.textContent} ${'And more words of it. '.repeat(24)}`;
  });
}
