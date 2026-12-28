// What a visitor does near the bar at the bottom of the page, and the way in that the stylesheet
// plays as a page loads, held at one end or the other.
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

/**
 * Gives the focus to one of the page's things, having first scrolled so that it begins just under the
 * top of the bar, with all of it out of sight: the browser then has to move it clear. It has to be
 * all of it, since Firefox leaves where it is a thing that already shows in part.
 */
export function focusFromBehindTheBar(index: number): void {
  slotBarPage.bar().then(($bar) => {
    slotBarPage.focusable(index).then(($element) => {
      const element = $element[0];
      const bar = $bar[0];
      const page = element?.ownerDocument.defaultView;
      if (!element || !bar || !page) throw new Error(`The page has nothing to focus at ${index}`);
      (page.document.activeElement as HTMLElement | null)?.blur();
      page.scrollBy(0, element.getBoundingClientRect().top - bar.getBoundingClientRect().top - 1);
      element.focus();
    });
  });
}

export function scrollToEnd(): void {
  cy.scrollTo('bottom', { ensureScrollable: false });
}
