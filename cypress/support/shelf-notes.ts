// What a page of shelves has said and been asked, noted on its window for a test to read.
import type { ShelfChange } from '../../src/lib/shelves';

export type Noted = Window & {
  /** What the last `shelfchange` said. */
  lastShelfChange?: { id: string; whole: boolean };
  /** How many of the wheel events a test made the page took for itself. */
  wheelsTaken?: number;
  /** How far down the page was scrolled at each frame. */
  way?: number[];
  /** Where it could come to rest while a test's finger was still moving it. */
  placesToRest?: PlacesToRest;
};

/**
 * Which shelves, counted from 0, are no place for the page to rest, and how many ends of what is
 * taller than the window are one.
 */
export type PlacesToRest = { passed: number[]; feet: number };

export function placesToRestOf(page: Document): PlacesToRest {
  const align = (element: Element, part?: string): string | undefined =>
    page.defaultView?.getComputedStyle(element, part).scrollSnapAlign;
  const shelves = [...page.querySelectorAll('[data-shelf]')];
  const all = [...page.querySelectorAll('[data-shelf-over]'), ...shelves];
  return {
    passed: shelves.flatMap((shelf, index) => (align(shelf) === 'none' ? [index] : [])),
    feet: all.filter((one) => align(one, '::after') === 'end').length,
  };
}

export function noteShelfChanges(page: Noted): void {
  page.document.addEventListener('shelfchange', (event) => {
    const { shelf, whole } = (event as CustomEvent<ShelfChange>).detail;
    page.lastShelfChange = { id: shelf.id, whole };
  });
}

/** Notes where the page is at every frame from here on. */
export function noteTheWayOf(page: Noted): void {
  const way: number[] = [page.scrollY];
  page.way = way;
  const next = (): void => {
    way.push(page.scrollY);
    page.requestAnimationFrame(next);
  };
  page.requestAnimationFrame(next);
}
