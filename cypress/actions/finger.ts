// What a visitor does with a finger on a page of shelves, and how a test makes such a page.
import * as shelvesPage from '../pages/shelves';
import { jumpOnceStyled } from '../support/first-jump';
import { realSwipe, realTap } from '../support/real-input';
import { TIME_TO_SCROLL, waitForRest } from '../support/settled';
import { placesToRestOf, type Noted } from '../support/shelf-notes';
import { visitUntilShown } from '../support/shown';

/** What a page is to be, whatever the fixtures and the machine's fonts make of it. */
export type Made = {
  /** How tall what stands over the first shelf is, in pixels, its own matter at its foot. */
  over?: number;
  /** How tall each shelf is, from the first down, its stage at its foot. */
  shelves?: readonly number[];
  /** How many shelves there are: the last one again and again. */
  count?: number;
  /** Whether a browser that cannot be given a finger says that the main pointer is one. */
  sayFinger?: boolean;
};

function make(page: Document, { over: tall, shelves: heights = [], count = 0 }: Made): void {
  const { over, shelves } = shelvesPage.standing(page);
  // Such as an entry's page, which a test goes to from a list.
  if (!over) return;
  if (tall !== undefined) {
    over.style.minHeight = `${tall}px`;
    over.style.justifyContent = 'flex-end';
  }
  heights.forEach((height, index) => {
    const shelf = shelves[index];
    if (!shelf) throw new Error(`The page has no shelf ${index + 1}`);
    shelf.style.minHeight = `${height}px`;
    shelf.style.alignContent = 'space-between';
  });
  const last = shelves.at(-1);
  for (let more = count - shelves.length; last && more > 0; more -= 1) {
    const copy = last.cloneNode(true) as HTMLElement;
    copy.id = `${last.id}-${more}`;
    last.after(copy);
  }
}

/**
 * Visits a page of shelves, which is made what the test needs once it is read, before its scripts run.
 * It is made so again whenever the test comes back to it.
 */
export function visit(path: string, made: Made = {}): void {
  cy.on('window:before:load', (page) => {
    page.document.addEventListener('readystatechange', () => make(page.document, made), {
      once: true,
    });
    if (!made.sayFinger) return;
    const ask = page.matchMedia.bind(page);
    page.matchMedia = (query) => {
      const answer = ask(query);
      if (query === '(pointer: coarse)') Object.defineProperty(answer, 'matches', { value: true });
      return answer;
    };
  });
  visitUntilShown(path, jumpOnceStyled);
}

// How fast the finger of an ordinary flick goes at most, in pixels a millisecond, and that of a fast one
// at least.
const QUICK = 1.2;
const FAST = 5;

/**
 * An ordinary flick that takes the page down (1) or back up (-1), seen to its end: the finger itself
 * goes `by` pixels. The page is held by the first stop that is past where the finger leaves off, by 15
 * pixels or more, and by none that the finger passes itself. Chromium only.
 */
export function flick(way: 1 | -1, by = 40): void {
  realSwipe({ by: way * by, takes: by / QUICK });
  waitForRest();
}

/** One of a finger in a hurry, which goes 500 pixels itself. Chromium only. */
export function flickFast(way: 1 | -1): void {
  realSwipe({ by: way * 500, takes: 500 / FAST, hurries: true });
  waitForRest();
}

/** A tap on what shows of a thing. Chromium only. */
export function tap(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  realTap(target);
}

/** A slow drag, with the finger held still before it is lifted, seen to its end. Chromium only. */
export function drag(by: number): void {
  realSwipe({ by, takes: 300, held: 150 });
  waitForRest();
}

/**
 * A finger that takes the page along at `speed` (pixels a millisecond) for 80ms and is `then` lifted, or
 * held still.
 */
export function pull(speed: number, then: 'lifted' | 'held'): void {
  run(speed, then);
}

/** The page taken along as `pull` does it, with no finger that anybody has told it of. */
export function runOn(speed: number): void {
  run(speed);
}

// A page is told of it by its own frames, whose times are made up. The browser's snapping is kept out of
// it, and where the page could rest at the end of it is noted.
function run(speed: number, finger?: 'lifted' | 'held'): void {
  cy.window().then(
    TIME_TO_SCROLL,
    (page: Cypress.AUTWindow & Noted) =>
      new Cypress.Promise<void>((resolve) => {
        page.document.documentElement.style.scrollSnapType = 'none';
        let time = page.performance.now();
        Object.defineProperty(page.document, 'timeline', {
          configurable: true,
          get: () => ({ currentTime: time }),
        });
        const touch = (type: string, touches: number): void => {
          const event = new page.Event(type);
          Object.defineProperty(event, 'touches', { value: { length: touches } });
          page.dispatchEvent(event);
        };
        if (finger) touch('touchstart', 1);
        const next = (left: number): void => {
          if (left === 0) {
            page.placesToRest = placesToRestOf(page.document);
            if (finger === 'lifted') touch('touchend', 0);
            return resolve();
          }
          page.addEventListener('scroll', () => next(left - 1), { once: true });
          time += 16;
          page.scrollBy({ top: speed * 16, behavior: 'instant' });
        };
        next(5);
      }),
  );
}
