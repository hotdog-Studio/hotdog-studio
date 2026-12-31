// What a visitor does on a page of shelves, and what a test does to the page to stand for it.
import * as shelvesPage from '../pages/shelves';
import type { ShelfName } from '../pages/shelves';
import { watchNextKey } from '../support/default-action';
import { jumpOnceStyled } from '../support/first-jump';
import { pressToScroll, realClick, realHover, realPointerAway } from '../support/real-input';
import { TIME_TO_SCROLL } from '../support/settled';
import { noteShelfChanges, noteTheWayOf, type Noted } from '../support/shelf-notes';
import { visitUntilShown } from '../support/shown';

/**
 * Visits a page of shelves, noting what each `shelfchange` says. With `withoutScrollEnd` the page's
 * script is never told that a scroll has ended.
 */
export function visit(path = '/', { withoutScrollEnd = false } = {}): void {
  visitUntilShown(path, (page) => {
    noteShelfChanges(page);
    jumpOnceStyled(page);
    if (withoutScrollEnd) {
      // At the window on the way down, so that the event goes no further.
      page.addEventListener('scrollend', (event) => event.stopImmediatePropagation(), {
        capture: true,
      });
    }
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

/**
 * So many notches down (1) or up (-1), each `apart` ms after the one before by its own account and all
 * before the page has drawn a frame.
 */
export function notches(count: number, apart: number, { way = 1, from = 0 } = {}): void {
  wheel(Array.from({ length: count }, (_, at) => [from + at * apart, 100 * way] as const));
}

/** As many notches down 25ms apart by their own account, one a frame: the page is under way for them. */
export function turnFast(count: number): void {
  cy.window().then(
    TIME_TO_SCROLL,
    (page) =>
      new Cypress.Promise<void>((resolve) => {
        let told = 0;
        const next = (): void => {
          if (told === count) return resolve();
          turn(page, told * 25, 100);
          told += 1;
          page.requestAnimationFrame(next);
        };
        next();
      }),
  );
}

/**
 * A swipe on a trackpad: up to its peak, and then what the pad sends once the fingers have left, which
 * only falls. Its events are 12ms apart by their own account.
 */
export function swipeOnATrackpad(peak: number, from = 0): void {
  const sizes = [4, 14, 33, 58, 82].filter((size) => size < peak);
  for (let size = peak; size >= 1; size *= 0.95) sizes.push(size);
  wheel(sizes.map((size, at) => [from + at * 12, size] as const));
}

/** Notes where the page is at every frame from here on. */
export function noteTheWay(): void {
  cy.window().then((page) => noteTheWayOf(page));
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
 * A notch down, and another once that has taken the page 150px, or once the page has stood still for
 * 100ms where it took it. The page's way is noted. It takes itself to be on its way for longer than that
 * only with its timers held.
 */
export function notchAndAnother(when: 'on the way' | 'at rest'): void {
  cy.window().then(
    TIME_TO_SCROLL,
    (page) =>
      new Cypress.Promise<void>((resolve) => {
        const from = page.scrollY;
        let [at, since] = [from, 0];
        const look = (now: number): void => {
          if (page.scrollY !== at || at === from) [at, since] = [page.scrollY, now];
          if (when === 'at rest' ? now - since < 100 : at - from < 150) {
            page.requestAnimationFrame(look);
            return;
          }
          turn(page, 1000, 100);
          resolve();
        };
        noteTheWayOf(page);
        turn(page, 0, 100);
        page.requestAnimationFrame(look);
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
 * stays where it is, and hears of a scroll only what `sayItScrolled` and `sayAScrollEnded` say.
 * With `loseTheFirst` it does so for the first of them alone.
 */
export function watchMoves({ makeNone = false, loseTheFirst = false } = {}): void {
  cy.window().then((page) => {
    if (makeNone) cy.stub(page, 'scrollTo').as('moves');
    else if (loseTheFirst) {
      cy.stub(page, 'scrollTo').as('moves').callThrough().onFirstCall().returns(undefined);
    } else cy.spy(page, 'scrollTo').as('moves');
  });
}

/** What a browser tells a page as it scrolls, with the page staying where it is. */
export function sayItScrolled(): void {
  cy.window().then((page) => {
    page.document.dispatchEvent(new page.Event('scroll', { bubbles: true }));
  });
}

/** What a browser tells a page as a scroll ends, with the page staying where it is. */
export function sayAScrollEnded(): void {
  cy.window().then((page) => {
    page.document.dispatchEvent(new page.Event('scrollend', { bubbles: true }));
  });
}

// What a browser tells a page that a pinch has brought to `scale`. The page of a test is in a frame,
// which no pinch enlarges.
function pinchTo(scale: number): void {
  cy.window().then((page) => {
    const seen = page.visualViewport;
    if (!seen) throw new Error('The browser does not say how far a pinch has enlarged the page');
    Object.defineProperty(seen, 'scale', { configurable: true, value: scale });
    seen.dispatchEvent(new page.Event('resize'));
  });
}

/** The page enlarged to twice its size by a pinch, as far as its script can tell. */
export function enlargeWithAPinch(): void {
  pinchTo(2);
}

/** The page brought back to its own size by a pinch, as far as its script can tell. */
export function pinchBackToItsOwnSize(): void {
  pinchTo(1);
}

export function pressLight(name: ShelfName): void {
  shelvesPage.light(name).click({ scrollBehavior: false });
}

export function pressEnd(): void {
  pressToScroll('End');
}

export function pressHome(): void {
  pressToScroll('Home');
}

export function pressDown(): void {
  pressToScroll('ArrowDown');
}

export function pressUp(): void {
  pressToScroll('ArrowUp');
}

// The events are made by the test, so they move nothing by themselves, and every browser can be sent
// them.
function keyDown(
  page: Window & typeof globalThis,
  key: string,
  held: KeyboardEventInit,
  time?: number,
): void {
  const on = page.document.activeElement ?? page.document.body;
  const event = new page.KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...held,
  });
  if (time !== undefined) Object.defineProperty(event, 'timeStamp', { value: time });
  on.dispatchEvent(event);
}

/** A key pressed down on whatever has the focus. Whether it was left to the browser can be asked. */
export function tellKey(key: string, held: KeyboardEventInit = {}): void {
  watchNextKey();
  cy.window().then((page) => keyDown(page, key, held));
}

/**
 * A key pressed on something as soon as it has the focus, with no frame between the two, and with the
 * page left where it is by the browser.
 */
export function focusAndTellKey(target: Cypress.Chainable<JQuery<HTMLElement>>, key: string): void {
  target.then(($element) => {
    const page = $element[0]?.ownerDocument.defaultView;
    if (!page) throw new Error('There is nothing to focus');
    $element[0]?.focus({ preventScroll: true });
    keyDown(page, key, {});
  });
}

/** Keys pressed one straight after another, with no frame between them. */
export function tellKeysAtOnce(keys: readonly string[]): void {
  cy.window().then((page) => keys.forEach((key) => keyDown(page, key, {})));
}

/** A key held down for `ms`: sent as it is pressed, and from half a second on every 40ms again. */
export function holdKey(key: string, ms: number): void {
  cy.window().then((page) => {
    keyDown(page, key, {}, 0);
    for (let time = 500; time <= ms; time += 40) keyDown(page, key, { repeat: true }, time);
  });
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
 * A notch down, and two frames later something done to `target`, with the page on its way: the focus
 * given to it, or its link followed, as Enter does.
 */
export function notchAndAsThePageMoves(
  act: 'focus' | 'click',
  target: Cypress.Chainable<JQuery<HTMLElement>>,
): void {
  target.then(($element) => {
    notch(1, 1000);
    letFramesPass();
    cy.then(() => $element[0]?.[act]());
  });
}

/** As that, for a wheel that is turned fast, so that the page glides. */
export function turnFastAndAsThePageGlides(
  count: number,
  act: 'focus' | 'click',
  target: Cypress.Chainable<JQuery<HTMLElement>>,
): void {
  target.then(($element) => {
    turnFast(count);
    cy.then(() => $element[0]?.[act]());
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
