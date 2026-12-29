// What a visitor does with a finger on a page of shelves, and how a test makes such a page.
import * as shelvesPage from '../pages/shelves';
import { jumpOnceStyled } from '../support/first-jump';
import { realSwipe, realTap } from '../support/real-input';
import { waitForRest } from '../support/settled';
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

// How fast the finger of a flick goes, in pixels a millisecond. With no snapping the page would run on
// past several shelves.
const QUICK = 2.3;

function swipe(by: number, takes: number, held?: number): void {
  realSwipe({ by, takes, ...(held !== undefined && { held }) });
  waitForRest();
}

/**
 * A quick flick that takes the page down (1) or back up (-1), seen to its end: the finger itself goes
 * `by` pixels. No stop holds the page that it passes itself, nor one in the next 75 or so, as the page
 * is that much further on when a browser begins to look for one, and some 130 on a busy computer. So a
 * stop that a test counts on is 160 or more past where the finger leaves off. Only the end of the page,
 * which nothing goes past, may be nearer. Chromium only.
 */
export function flick(way: 1 | -1, by = 40): void {
  swipe(way * by, by / QUICK);
}

/** One as hard as a finger makes it. Chromium only. */
export function flickHard(way: 1 | -1): void {
  swipe(way * 300, 60);
}

/** A tap on what shows of a thing. Chromium only. */
export function tap(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  realTap(target);
}

/** A slow drag, with the finger held still before it is lifted, seen to its end. Chromium only. */
export function drag(by: number): void {
  swipe(by, 600, 300);
}
