// What a visitor does on a page of shelves, and what a test does to the page to stand for it.
import * as shelvesPage from '../pages/shelves';
import type { ShelfName } from '../pages/shelves';
import { pressToEnd, realClick, realHover, realPointerAway } from '../support/real-input';
import { TIME_TO_SCROLL } from '../support/settled';
import { noteShelfChanges, type Noted } from '../support/shelf-notes';

/**
 * Visits a page of shelves, noting what each `shelfchange` says. With `withoutScrollEnd` the page's
 * script is never told that a scroll has ended.
 */
export function visit(path = '/', { withoutScrollEnd = false } = {}): void {
  cy.visit(path, {
    onBeforeLoad: (page) => {
      noteShelfChanges(page);
      if (withoutScrollEnd) {
        // At the window on the way down, so that the event goes no further.
        page.addEventListener('scrollend', (event) => event.stopImmediatePropagation(), {
          capture: true,
        });
      }
    },
  });
}

// A wheel event that says when it was made, which is what the page tells one gesture from another by.
function turn(page: Window & typeof globalThis & Noted, time: number, delta: number): void {
  const event = new page.WheelEvent('wheel', { deltaY: delta, bubbles: true, cancelable: true });
  Object.defineProperty(event, 'timeStamp', { value: time });
  page.document.body.dispatchEvent(event);
  page.wheelsTaken = (page.wheelsTaken ?? 0) + (event.defaultPrevented ? 1 : 0);
}

/** Wheel events, each given by the time it was made and its deltaY. */
export function wheel(events: readonly (readonly [time: number, delta: number])[]): void {
  cy.window().then((page) => {
    for (const [time, delta] of events) turn(page, time, delta);
  });
}

/** One notch of a wheel, down (1) or up (-1), made at `time`. */
export function notch(way: 1 | -1, time: number): void {
  wheel([[time, 100 * way]]);
}

/** A notch, waiting until the browser says that the scroll it caused has ended. */
export function notchAndHearItEnd(way: 1 | -1, time: number): void {
  cy.window().then(
    TIME_TO_SCROLL,
    (page) =>
      new Cypress.Promise<void>((resolve) => {
        page.addEventListener('scrollend', () => resolve(), { once: true });
        turn(page, time, 100 * way);
      }),
  );
}

/**
 * A wheel that keeps turning until the page is at its end: an event each frame, each 12ms after the
 * one before by its own account, so that it is one gesture however busy the computer is.
 */
export function keepTurningToTheEnd(): void {
  cy.window().then(
    TIME_TO_SCROLL,
    (page) =>
      new Cypress.Promise<void>((resolve) => {
        let time = 0;
        const next = (): void => {
          const end = page.document.documentElement.scrollHeight - page.innerHeight;
          if (page.scrollY >= end - 1) return resolve();
          time += 12;
          turn(page, time, 18);
          page.requestAnimationFrame(next);
        };
        next();
      }),
  );
}

/**
 * Notes every move that the page's script asks of the window from here on. With `makeNone` the page
 * stays where it is, and hears of a scroll only what `sayItScrolled` says.
 */
export function watchMoves({ makeNone = false } = {}): void {
  cy.window().then((page) => {
    if (makeNone) cy.stub(page, 'scrollTo').as('moves');
    else cy.spy(page, 'scrollTo').as('moves');
  });
}

/** What a browser tells a page as it scrolls, with the page staying where it is. */
export function sayItScrolled(): void {
  cy.window().then((page) => {
    page.document.dispatchEvent(new page.Event('scroll', { bubbles: true }));
  });
}

/** The page enlarged to twice its size by a pinch, as far as its script can tell. */
export function enlargeWithAPinch(): void {
  cy.window().then((page) => {
    Object.defineProperty(page, 'visualViewport', { configurable: true, value: { scale: 2 } });
  });
}

export function pressLight(name: ShelfName): void {
  shelvesPage.light(name).click({ scrollBehavior: false });
}

export function pressEnd(): void {
  pressToEnd('End');
}

export function pressHome(): void {
  pressToEnd('Home');
}

/** Lets the page draw two frames, in which its script does what it put off to the next. */
export function letFramesPass(): void {
  cy.window().then(
    (page) =>
      new Cypress.Promise<void>((resolve) => {
        page.requestAnimationFrame(() => page.requestAnimationFrame(() => resolve()));
      }),
  );
}

// Frames in a row with nothing said of a scroll, after which the page is taken to be still.
const STILL_FRAMES = 10;

/**
 * Lets the page come to rest: until it has said nothing of a scroll, and kept its place, for some
 * frames in a row. A page within a pixel of its stop may still have a frame to go, and on a slow
 * machine that frame is a long time coming.
 */
export function letThePageComeToRest(): void {
  cy.window().then(
    (page) =>
      new Cypress.Promise<void>((resolve) => {
        let still = 0;
        let last = page.scrollY;
        const stir = (): void => {
          still = 0;
        };
        const next = (): void => {
          still = page.scrollY === last ? still + 1 : 0;
          last = page.scrollY;
          if (still < STILL_FRAMES) {
            page.requestAnimationFrame(next);
            return;
          }
          page.removeEventListener('scroll', stir);
          resolve();
        };
        page.addEventListener('scroll', stir, { passive: true });
        page.requestAnimationFrame(next);
      }),
  );
}

/**
 * Two things given the focus one after the other with two frames between, as two key presses would:
 * the page has begun to move for the first when the second takes the focus.
 */
export function focusOneAndAsThePageMovesAnother(
  first: Cypress.Chainable<JQuery<HTMLElement>>,
  second: Cypress.Chainable<JQuery<HTMLElement>>,
): void {
  first.then(($first) => {
    second.then(($second) => {
      $first[0]?.focus();
      letFramesPass();
      cy.then(() => $second[0]?.focus());
    });
  });
}

/**
 * What a browser tells a page when its window loses the focus and has it again: the window's `blur`,
 * and then `focusin` from what has the focus. Without the first it is a move of the focus.
 */
export function sayFocusIsBack(
  target: Cypress.Chainable<JQuery<HTMLElement>>,
  { windowLeft = true } = {},
): void {
  target.then(($element) => {
    cy.window({ log: false }).then((page) => {
      if (windowLeft) page.dispatchEvent(new page.Event('blur'));
      $element[0]?.dispatchEvent(new page.FocusEvent('focusin', { bubbles: true }));
    });
  });
}

/** The page put into the browser's cache and brought back from it, as far as the page can tell. */
export function leaveAndReturnFromTheCache(): void {
  cy.window().then((page) => {
    for (const type of ['pagehide', 'pageshow']) {
      page.dispatchEvent(new page.PageTransitionEvent(type, { persisted: true }));
    }
  });
}

/** Notes, where the next page can read it, how far down this one was when it was left. */
export function noteWhereThePageIsLeft(): void {
  cy.window().then((page) => {
    page.addEventListener('pagehide', () => {
      page.sessionStorage.setItem('left-at', String(page.scrollY));
    });
  });
}

/** A real press and release of the mouse on what shows of a thing. Chromium only. */
export function clickWithTheMouse(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  realClick(target);
}

/** A real mouse moved over what shows of a thing. Chromium only. */
export function moveThePointerOver(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  realHover(target);
}

export function moveThePointerAway(): void {
  realPointerAway();
}

/** Every stage made faint, over whatever its animation says: a fault for a control to find. */
export function fadeTheStages(): void {
  cy.document().then((page) => {
    for (const stage of page.querySelectorAll<HTMLElement>('.shelf-stage')) {
      stage.style.setProperty('opacity', '0.3', 'important');
    }
  });
}
