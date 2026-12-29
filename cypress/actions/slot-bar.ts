// What a visitor does near the bar at the bottom of the page, and the way in that the stylesheet
// plays as a page loads, held at one end or the other.
import * as albumPage from '../pages/album';
import * as deckPage from '../pages/deck';
import type { DeckName } from '../pages/deck';
import * as sitePage from '../pages/site';
import * as slotBarPage from '../pages/slot-bar';

function eachAnimation(move: (animation: Animation) => void): void {
  slotBarPage.bar().then(($bar) => {
    for (const animation of $bar[0]?.getAnimations({ subtree: true }) ?? []) move(animation);
  });
}

export function holdWayInAtItsStart(): void {
  eachAnimation((animation) => {
    // Under Cypress, Firefox at times styles the page before its stylesheets have come and then
    // starts a transition on the light, which would lie over the way in. That is no part of it.
    if ('transitionProperty' in animation) {
      animation.finish();
      return;
    }
    animation.pause();
    animation.currentTime = 0;
  });
}

export function finishWayIn(): void {
  eachAnimation((animation) => animation.finish());
}

/** Scrolls by as much as is asked of the thing's box and the bar's top edge, then focuses it. */
function scrollThenFocus(
  target: Cypress.Chainable<JQuery<HTMLElement>>,
  by: (box: DOMRect, barTop: number) => number,
): void {
  slotBarPage.bar().then(($bar) => {
    target.then(($element) => {
      const element = $element[0];
      const bar = $bar[0];
      const page = element?.ownerDocument.defaultView;
      if (!element || !bar || !page) throw new Error('There is nothing to focus');
      (page.document.activeElement as HTMLElement | null)?.blur();
      page.scrollBy(0, by(element.getBoundingClientRect(), bar.getBoundingClientRect().top));
      element.focus();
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

/** The same of an entry's cartridge in the list at the foot of another entry's page. */
export function focusCartridgeFromBehindTheBar(name: string): void {
  focusFromBehind(sitePage.mainLink(name));
}

/**
 * Gives the focus to a card's link that is all in sight, its foot at the top of the bar or just
 * above it: the browser has nothing to scroll.
 */
export function focusCardFromAboveTheBar(deck: DeckName, card: string): void {
  scrollThenFocus(deckPage.link(deck, card), (box, barTop) => Math.ceil(box.bottom - barTop));
}

export function scrollToEnd(): void {
  cy.scrollTo('bottom', { ensureScrollable: false });
}
