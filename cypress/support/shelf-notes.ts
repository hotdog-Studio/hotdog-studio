// What a page of shelves has said and been asked, noted on its window for a test to read.
import type { ShelfChange } from '../../src/lib/shelves';

export type Noted = Window & {
  /** What the last `shelfchange` said. */
  lastShelfChange?: { id: string; whole: boolean };
  /** How many of the wheel events a test made the page took for itself. */
  wheelsTaken?: number;
};

export function noteShelfChanges(page: Noted): void {
  page.document.addEventListener('shelfchange', (event) => {
    const { shelf, whole } = (event as CustomEvent<ShelfChange>).detail;
    page.lastShelfChange = { id: shelf.id, whole };
  });
}
