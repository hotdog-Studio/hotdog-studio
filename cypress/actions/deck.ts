// What a visitor does with a card deck of the home page.
import * as deckPage from '../pages/deck';
import type { DeckName } from '../pages/deck';
import { watchNextClick } from '../support/click-default';

/**
 * The home page as it would be sent with one card in its first deck. The others, their backdrops and
 * the controls are taken out once the page is read, which is before its script runs.
 */
export function visitWithOneProduct(): void {
  cy.visit('/', {
    onBeforeLoad: (page) => {
      const cut = (): void => {
        const deck = page.document.querySelector('[data-deck]');
        const spare =
          deck?.querySelectorAll(
            '[data-deck-card] ~ [data-deck-card], .deck-backdrop ~ .deck-backdrop, [data-deck-controls]',
          ) ?? [];
        for (const element of spare) element.remove();
      };
      page.document.addEventListener('readystatechange', cut, { once: true });
    },
  });
}

export function next(deck: DeckName): void {
  deckPage.nextButton(deck).click();
}

export function previous(deck: DeckName): void {
  deckPage.previousButton(deck).click();
}

export function pauseOrPlay(deck: DeckName): void {
  deckPage.toggleButton(deck).click();
}

/** Turns the deck with Next until the card is in front. */
export function bringToFront(deck: DeckName, card: string): void {
  deckPage.turnsTo(deck, card).then((turns) => {
    for (let turn = 0; turn < turns; turn += 1) next(deck);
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

/** A press of Next in a browser that gives a clicked button no focus, as Safari does. */
export function pressNextWithoutFocus(deck: DeckName): void {
  const press = { eventConstructor: 'PointerEvent', scrollBehavior: false as const };
  deckPage.nextButton(deck).trigger('pointerdown', press);
  deckPage.nextButton(deck).trigger('pointerup', press);
  deckPage
    .nextButton(deck)
    .its(0)
    .then((button: HTMLElement) => {
      button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    });
}

export function focusCard(deck: DeckName, card: string): void {
  deckPage.link(deck, card).focus();
}

export function scrollTo(deck: DeckName): void {
  deckPage.list(deck).scrollIntoView();
}

// The page stays where it is for the four below, so that what was in view stays in view. Cypress has
// no pointer to move about, so its arriving and leaving are told to the deck.
export function pointerOnto(deck: DeckName): void {
  deckPage
    .deck(deck)
    .trigger('pointerenter', { eventConstructor: 'PointerEvent', scrollBehavior: false });
}

export function pointerAway(deck: DeckName): void {
  deckPage
    .deck(deck)
    .trigger('pointerleave', { eventConstructor: 'PointerEvent', scrollBehavior: false });
}

export function takeFocusAway(deck: DeckName): void {
  deckPage.focused(deck).blur();
}

/** What a click of Cypress's own leaves behind: its pointer on the deck and the focus in it. */
export function letGo(deck: DeckName): void {
  pointerAway(deck);
  takeFocusAway(deck);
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
  // A finger that is lifted is gone, and the browser says so.
  if (pointerType === 'touch') pointerAway(deck);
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

// The clock is the test's from the next page load on: nothing waits for real.
export function takeClock(): void {
  cy.clock();
}

export function passTime(milliseconds: number): void {
  cy.tick(milliseconds);
}

// The browser cannot be asked to hide its tab, so the page is told that it is hidden.
export function hidePage(): void {
  cy.document().then((page) => {
    Object.defineProperty(page, 'visibilityState', { configurable: true, get: () => 'hidden' });
    page.dispatchEvent(new Event('visibilitychange'));
  });
}

export function showPage(): void {
  cy.document().then((page) => {
    Reflect.deleteProperty(page, 'visibilityState');
    page.dispatchEvent(new Event('visibilitychange'));
  });
}
