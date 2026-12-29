// The photos shown as polaroids: an album's own, and the latest photos on the home page. What each
// margin says, what lies behind it, and whether anything lies over it.
import { settled } from '../support/settled';
import * as read from './read';
import * as sitePage from './site';

export type Where = 'album' | 'home';

function list(where: Where): Cypress.Chainable<JQuery<HTMLElement>> {
  return where === 'album'
    ? cy.oneByRole('list', { name: 'Photos' })
    : sitePage.region('Latest photos').oneByRole('list');
}

function items(where: Where): Cypress.Chainable<JQuery<HTMLElement>> {
  return list(where).getByRole('listitem');
}

/** A polaroid, counted from 1 as a visitor counts them: the paper, with its photo and its margin. */
export function polaroid(where: Where, position: number): Cypress.Chainable<JQuery<HTMLElement>> {
  if (!Number.isInteger(position) || position < 1) {
    throw new Error(`Positions count from 1: there is no polaroid ${position}`);
  }
  return items(where)
    .eq(position - 1)
    .findOne<HTMLElement>('.polaroid');
}

/** The link that a polaroid is, counted from 1. */
export function link(where: Where, position: number): Cypress.Chainable<JQuery<HTMLElement>> {
  return items(where)
    .eq(position - 1)
    .oneByRole('link');
}

const margin = (item: Element): HTMLElement => {
  const found = item.querySelector<HTMLElement>('.polaroid-data');
  if (!found) throw new Error('A polaroid has no margin');
  return found;
};

/**
 * The middle of a polaroid's margin, from the top left corner of the box the polaroid is drawn in:
 * where a click on the paper, and not on the photo, lands.
 */
export function marginPoint(
  where: Where,
  position: number,
): Cypress.Chainable<{ x: number; y: number }> {
  return polaroid(where, position).then(($paper) => {
    const paper = $paper[0];
    if (!paper) throw new Error(`There is no polaroid ${position}`);
    const whole = paper.getBoundingClientRect();
    const foot = margin(paper).getBoundingClientRect();
    return {
      x: Math.round(foot.left + foot.width / 2 - whole.left),
      y: Math.round(foot.top + foot.height / 2 - whole.top),
    };
  });
}

/** What each polaroid's margin says, line by line, with ' | ' between them: '' for an empty one. */
export function margins(where: Where): Cypress.Chainable<string[]> {
  return items(where)
    .invoke('map', (_index: number, item: HTMLElement) =>
      Array.from(margin(item).children, (line) => read.collapse(line.textContent ?? '')).join(
        ' | ',
      ),
    )
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** How tall each margin is laid out, whatever the polaroid's tilt. */
export function marginHeights(where: Where): Cypress.Chainable<number[]> {
  return items(where)
    .invoke('map', (_index: number, item: HTMLElement) => margin(item).offsetHeight)
    .invoke('toArray') as Cypress.Chainable<number[]>;
}

/**
 * How much of a polaroid's margin the line with the camera's name leaves free beside itself, in the
 * box as laid out.
 */
export function spareBesideCameraName(position: number): Cypress.Chainable<number> {
  return polaroid('album', position).then(($paper) => {
    const paper = $paper[0];
    const name = paper?.querySelector<HTMLElement>('.polaroid-camera');
    if (!paper || !name) throw new Error(`Polaroid ${position} names no camera`);
    return margin(paper).clientWidth - name.offsetWidth;
  });
}

/** The colour behind each line of camera data: that of the nearest element round it that has one. */
export function behindData(where: Where): Cypress.Chainable<string[]> {
  return list(where).then(($list) => {
    const page = $list[0]?.ownerDocument.defaultView;
    if (!page) throw new Error('The list of photos is in no window');
    return Array.from($list[0]?.querySelectorAll('.polaroid-data > *') ?? [], (line) => {
      let element: Element | null = line;
      while (element) {
        const { backgroundColor } = page.getComputedStyle(element);
        if (backgroundColor !== 'rgba(0, 0, 0, 0)') return backgroundColor;
        element = element.parentElement;
      }
      return 'none';
    });
  });
}

const overlap = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * Each line of camera data in a list of polaroids that another polaroid's box lies over, by the
 * number of the polaroid that lies there and what the line says: [] when nothing covers any. Of the
 * boxes as drawn now, tilt and all.
 */
export function coveredLines(list: Element): string[] {
  // A polaroid that is not shown has no box, and covers nothing.
  const shown = Array.from(list.querySelectorAll('.polaroid')).filter(
    (paper) => paper.getClientRects().length > 0,
  );
  const lines = shown.flatMap((paper, owner) =>
    Array.from(paper.querySelectorAll('.polaroid-data > *'), (line) => ({ line, owner })),
  );
  if (lines.length === 0) throw new Error('No polaroid has camera data to be covered');
  return lines.flatMap(({ line, owner }) =>
    shown.flatMap((paper, number) =>
      number !== owner && overlap(paper.getBoundingClientRect(), line.getBoundingClientRect())
        ? [`polaroid ${number + 1} lies over "${line.textContent}" of ${owner + 1}`]
        : [],
    ),
  );
}

/** What is covered so in one of the lists of the page now open, read once the page has settled. */
export function coveredData(where: Where): Cypress.Chainable<string[]> {
  return list(where).then(($list) => {
    const element = $list[0];
    const page = element?.ownerDocument.defaultView;
    if (!element || !page) throw new Error('The list of photos is in no window');
    return settled(page).then(() => coveredLines(element));
  });
}

/** How many polaroids stand in each row, from the top, leaving out any that is not shown. */
export function rows(where: Where): Cypress.Chainable<number[]> {
  return items(where).then(($items) => {
    const tops = $items
      .toArray()
      .filter((item) => item.getClientRects().length > 0)
      // Where the item is laid out, which its own shift and tilt do not change.
      .map((item) => item.offsetTop);
    return [...new Set(tops)]
      .sort((a, b) => a - b)
      .map((top) => tops.filter((other) => other === top).length);
  });
}

/**
 * Each photo's drawn width, and the width its file's proportions give its drawn height. Both are of
 * the box as laid out, before any tilt.
 */
export function drawnShapes(): Cypress.Chainable<{ width: number; expected: number }[]> {
  return items('album').then(($items) =>
    $items.toArray().map((item) => {
      const link = item.querySelector<HTMLElement>('a');
      const image = item.querySelector('img');
      const page = item.ownerDocument.defaultView;
      if (!link || !image || !page) throw new Error('A polaroid has no linked photo');
      const { width, height } = page.getComputedStyle(image);
      const file = Number(link.dataset['width']) / Number(link.dataset['height']);
      return { width: parseFloat(width), expected: parseFloat(height) * file };
    }),
  );
}

/**
 * How each polaroid lies: its tilt, its size, its shift and whether it is raised over its neighbours.
 */
export function lie(where: Where): Cypress.Chainable<string[]> {
  return items(where)
    .invoke('map', (_index: number, item: HTMLElement) => {
      const page = item.ownerDocument.defaultView;
      if (!page) throw new Error('A polaroid is in no window');
      const { rotate, scale, translate, zIndex } = page.getComputedStyle(item);
      return `${rotate}, ${scale}, ${translate}, ${zIndex}`;
    })
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** The style of the line round a polaroid and of the one round its link: its focus ring. */
export function ringStyles(
  where: Where,
  position: number,
): Cypress.Chainable<{ polaroid: string; link: string }> {
  return polaroid(where, position).then(($paper) => {
    const paper = $paper[0];
    const link = paper?.querySelector('a');
    const page = paper?.ownerDocument.defaultView;
    if (!paper || !link || !page) throw new Error('A polaroid has no link');
    return {
      polaroid: page.getComputedStyle(paper).outlineStyle,
      link: page.getComputedStyle(link).outlineStyle,
    };
  });
}
