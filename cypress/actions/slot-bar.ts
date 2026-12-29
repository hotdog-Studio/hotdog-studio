// What a visitor does near the bar at the bottom of the page, and the way in that the stylesheet
// plays as a page loads, held where a test wants it: the cartridge going into the slot, the light
// coming on, and then what the page holds coming in.
import * as albumPage from '../pages/album';
import * as deckPage from '../pages/deck';
import type { DeckName } from '../pages/deck';
import * as sitePage from '../pages/site';
import * as slotBarPage from '../pages/slot-bar';

function eachAnimation(move: (animation: Animation) => void): void {
  slotBarPage.bar().then(($bar) => {
    const page = $bar[0]?.ownerDocument;
    if (page) slotBarPage.wayInPlayed(page).all.forEach(move);
  });
}

function holdAt(animation: Animation, milliseconds: number): void {
  // Under Cypress, Firefox at times styles the page before its stylesheets have come and then
  // starts a transition on the light, which would lie over the way in. That is no part of it.
  if ('transitionProperty' in animation) {
    animation.finish();
    return;
  }
  animation.pause();
  animation.currentTime = milliseconds;
}

export function holdAtStart(animation: Animation): void {
  holdAt(animation, 0);
}

export function holdWayInAtItsStart(): void {
  eachAnimation(holdAtStart);
}

/** As far as this, counted from the page's first frame. */
export function moveWayInTo(milliseconds: number): void {
  eachAnimation((animation) => holdAt(animation, milliseconds));
}

export function finishWayIn(): void {
  eachAnimation((animation) => animation.finish());
}

/**
 * Scrolls by as much as is asked of the thing's box and the bar's top edge, then focuses it. `then`
 * sees where the scrolling left the thing and the bar, before it takes the focus.
 */
function scrollThenFocus(
  target: Cypress.Chainable<JQuery<HTMLElement>>,
  by: (box: DOMRect, barTop: number) => number,
  then?: (box: DOMRect, barTop: number) => void,
  options?: FocusOptions,
): void {
  slotBarPage.bar().then(($bar) => {
    target.then(($element) => {
      const element = $element[0];
      const bar = $bar[0];
      const page = element?.ownerDocument.defaultView;
      if (!element || !bar || !page) throw new Error('There is nothing to focus');
      (page.document.activeElement as HTMLElement | null)?.blur();
      page.scrollBy(0, by(element.getBoundingClientRect(), bar.getBoundingClientRect().top));
      then?.(element.getBoundingClientRect(), bar.getBoundingClientRect().top);
      element.focus(options);
    });
  });
}

function focusFromBehind(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  scrollThenFocus(target, (box, barTop) => box.top - barTop - 1);
}

/**
 * Gives the focus to one of the page's things, having first scrolled so that it begins just under the
 * top of the bar, with all of it out of sight: the browser then has to move it clear. It has to be
 * all of it, since Firefox leaves where it is a thing that already shows in part.
 */
export function focusFromBehindTheBar(index: number): void {
  focusFromBehind(slotBarPage.focusable(index));
}

/** The same of a photo's link on an album's page. */
export function focusPhotoFromBehindTheBar(position: number): void {
  focusFromBehind(albumPage.thumbnail(position));
}

/**
 * Gives the focus to a link that is all in sight, its foot at the top of the bar or just above it:
 * of the link itself the browser has nothing to scroll.
 */
function focusFromAbove(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  scrollThenFocus(target, (box, barTop) => Math.ceil(box.bottom - barTop));
}

/** A card's link on the home page, all of it in sight with its foot at the bar as it takes the focus. */
export function focusCardFromAboveTheBar(deck: DeckName, card: string): void {
  scrollThenFocus(
    deckPage.link(deck, card),
    (box, barTop) => Math.ceil(box.bottom - barTop),
    (box, barTop) => {
      const clear = barTop - box.bottom;
      if (box.top < 0 || clear < 0 || clear > 1) {
        throw new Error(
          `The link is not in sight with its foot at the bar: ${clear}px clear of it`,
        );
      }
    },
  );
}

/**
 * The name of an entry's cartridge in the list at the foot of another entry's page: the cartridge
 * goes on below it, under the bar.
 */
export function focusCartridgeFromAboveTheBar(name: string): void {
  focusFromAbove(sitePage.mainLink(name));
}

/** The same, from behind the bar, where the browser would scroll to the link alone. */
export function focusCartridgeFromBehindTheBar(name: string): void {
  focusFromBehind(sitePage.mainLink(name));
}

/**
 * The same once the page has been scrolled past the link, all of it above the window: the way the
 * focus comes to it going backwards, with Shift and Tab.
 */
export function focusCartridgeFromAboveTheWindow(name: string): void {
  scrollThenFocus(
    sitePage.mainLink(name),
    // Rounded up, as WebKit scrolls by whole pixels and would leave part of one in the window.
    (box) => Math.ceil(box.bottom),
    (box) => {
      if (box.bottom > 0.5) throw new Error('The page cannot be scrolled past the link');
    },
  );
}

/**
 * The same with the bar's top edge across the middle of the link, in a browser that leaves it there:
 * every browser is asked to, as Firefox does by itself.
 */
export function focusCartridgeCutByTheBar(name: string): void {
  scrollThenFocus(
    sitePage.mainLink(name),
    (box, barTop) => Math.round(box.top + box.height / 2 - barTop),
    (box, barTop) => {
      if (box.top >= barTop || box.bottom <= barTop + 1) {
        throw new Error('The bar does not cut the link');
      }
    },
    { preventScroll: true },
  );
}

/**
 * What a browser tells a page as the visitor leaves its window and returns: the focus leaves what
 * has it, which stays the document's active element, and then is given back to it.
 */
export function leaveTheWindowAndReturn(): void {
  cy.document().then((page) => {
    const window = page.defaultView;
    const focused = page.activeElement;
    if (!window || !focused || focused === page.body) throw new Error('Nothing has the focus');
    for (const type of ['focusout', 'focusin']) {
      focused.dispatchEvent(new window.FocusEvent(type, { bubbles: true }));
    }
  });
}

export function scrollToStart(): void {
  cy.scrollTo('top', { ensureScrollable: false });
}
