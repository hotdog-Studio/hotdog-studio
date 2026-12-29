// What a page shows of its cartridge coming out of the slot, and of what it holds coming in once the
// cartridge is in.
import { nextClickWasLeftToTheBrowser } from '../support/default-action';
import { departureBegan } from '../support/departure';
import * as sitePage from './site';
import * as slotBarPage from './slot-bar';

/** The animations a script made on an element: the stylesheet's have a name, or are transitions. */
export function scripted(element: Element): Animation[] {
  return element
    .getAnimations()
    .filter((one) => !('animationName' in one) && !('transitionProperty' in one));
}

export type Eject = { frames: number; duration: number; easing: string; fill: string };

/** What a script has the cartridge in the slot doing. */
export function ejects(): Cypress.Chainable<Eject[]> {
  return slotBarPage.slotCarts().then(($cart) =>
    $cart
      .toArray()
      .flatMap(scripted)
      .map((animation) => {
        const effect = animation.effect as KeyframeEffect;
        const { duration, easing, fill } = effect.getTiming();
        return {
          frames: effect.getKeyframes().length,
          duration: Number(duration),
          easing: easing ?? '',
          fill: fill ?? '',
        };
      }),
  );
}

export type Held = {
  /** How far through it is, in milliseconds. */
  at: number;
  delay: number;
  duration: number;
  fill: string;
};

/** The stylesheet's animations of one element, not those of a script. */
function stylesheets(element: Element): Held[] {
  return element
    .getAnimations()
    .filter((one) => 'animationName' in one)
    .map((animation) => {
      const { delay, duration, fill } = (animation.effect as KeyframeEffect).getTiming();
      return {
        at: Number(animation.currentTime ?? 0),
        delay: delay ?? 0,
        duration: Number(duration),
        fill: fill ?? '',
      };
    });
}

/** The way in of the cartridge in the slot, and of what the page holds, as far as each has got. */
export function wayInTimes(): Cypress.Chainable<{ cartridge: Held[]; content: Held[] }> {
  return slotBarPage.slotCarts().then(($cart) =>
    sitePage.main().then(($main) => ({
      cartridge: $cart.toArray().flatMap(stylesheets),
      content: $main.toArray().flatMap(stylesheets),
    })),
  );
}

/**
 * How much of what the page holds, and of its header, is seen: 0 to 1. And the name the stylesheet
 * gives the content's animation, which does not change with the time, and how that eases in.
 */
export function seen(): Cypress.Chainable<{
  content: number;
  header: number;
  name: string;
  easing: string;
}> {
  return sitePage.main().then(($main) => {
    const main = $main[0];
    const page = main?.ownerDocument.defaultView;
    const header = main?.ownerDocument.querySelector('header');
    if (!main || !page || !header) throw new Error('The page has no content, or no header');
    const style = page.getComputedStyle(main);
    return {
      content: Number(style.opacity),
      header: Number(page.getComputedStyle(header).opacity),
      name: style.animationName,
      easing: style.animationTimingFunction,
    };
  });
}

/**
 * What the photo viewer is over: whether it is open as a modal dialog, and what a pointer near the
 * top of the window, where the header is, would be on.
 */
export function viewer(): Cypress.Chainable<{ modal: boolean; atTheTop: string }> {
  return cy.document().then((page) => {
    const dialog = page.querySelector('dialog[data-lightbox]');
    const hit = page.elementFromPoint(page.documentElement.clientWidth / 2, 4);
    return {
      modal: dialog?.matches(':modal') ?? false,
      atTheTop: hit?.closest('dialog') ? 'dialog' : (hit?.tagName ?? ''),
    };
  });
}

export function leavingBegan(): Cypress.Chainable<boolean> {
  return departureBegan();
}

/** Whether the click that plugInActions.watchNextClick() watched was left alone by the page. */
export function lastClickWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return nextClickWasLeftToTheBrowser();
}
