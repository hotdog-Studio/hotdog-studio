// A page of shelves: where it rests, which shelf it is on, what its rail says and how large its
// stages are drawn.
import { waitForRest } from '../support/settled';
import { placesToRestOf, type Noted, type PlacesToRest } from '../support/shelf-notes';
import * as read from './read';
import * as sitePage from './site';

export type ShelfName = 'Built and shipped' | 'Side quests' | 'Latest photos';

export const SHELF_IDS: Record<ShelfName, string> = {
  'Built and shipped': 'built-and-shipped',
  'Side quests': 'side-quests',
  'Latest photos': 'latest-photos',
};

/** The root element, which says with `data-paged` whether the page moves a shelf at a time. */
export function root(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>('html');
}

export function shelf(name: ShelfName): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region(name);
}

/** The ids of the shelves that say they are the one the page is on. */
export function currentShelves(): Cypress.Chainable<string[]> {
  return read.attributes(
    cy.get<HTMLElement>('[data-shelf]').filter<HTMLElement>('[data-shelf-current]'),
    'id',
  );
}

export function rail(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('navigation', { name: 'Parts of this page' });
}

/** The rail as the stylesheet has it, drawn or not. A selector: one that is not drawn has no role. */
export function railElement(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>('.shelf-rail');
}

/** The light that leads to one shelf, drawn or not. */
export function lightTo(id: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>(`.shelf-rail a[href="#${id}"]`);
}

export function light(name: ShelfName): Cypress.Chainable<JQuery<HTMLElement>> {
  return rail().oneByRole('link', { name });
}

/** Where each lit light leads. */
export function litLights(): Cypress.Chainable<string[]> {
  return read.attributes(rail().find<HTMLElement>('a[aria-current="true"]'), 'href');
}

/** A link in a shelf, such as the one to the whole list at the end of its title line. */
export function shelfLink(name: ShelfName, link: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return shelf(name).oneByRole('link', { name: link });
}

/** The numbers and rules of title lines in what stands over the first shelf: there are none. */
export function overNumbers(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>('[data-shelf-over]').find<HTMLElement>('.shelf-no, .shelf-rule');
}

export function shelfNumbers(): Cypress.Chainable<string[]> {
  return read.texts(cy.get<HTMLElement>('.shelf-no'));
}

// A number read from one element, and read again for as long as an assertion asks.
function measure(
  selector: string,
  of: (element: HTMLElement, page: Window) => number,
): Cypress.Chainable<number> {
  return cy
    .getOne<HTMLElement>(selector)
    .invoke('map', (_index: number, element: HTMLElement) => {
      const page = element.ownerDocument.defaultView;
      if (!page) throw new Error(`${selector} is in no window`);
      return of(element, page);
    })
    .invoke('get', 0) as Cypress.Chainable<number>;
}

const pixels = (value: string): number => Number.parseFloat(value) || 0;

// How far under the window's top a shelf comes to rest, and how much the bar takes at its foot: the
// page's scroll padding.
const lead = (page: Window): number =>
  pixels(page.getComputedStyle(page.document.documentElement).scrollPaddingTop);
const bar = (page: Window): number =>
  pixels(page.getComputedStyle(page.document.documentElement).scrollPaddingBottom);
const end = (page: Window): number => page.document.documentElement.scrollHeight - page.innerHeight;
// The room a shelf has: the window less the stuck header and the bar, which is what `--z` is worked
// out from. The scroll padding above holds `--lead` too.
const room = (page: Window): number => {
  const header = page.document.querySelector('header.site-header');
  return page.innerHeight - (header?.getBoundingClientRect().bottom ?? 0) - bar(page);
};

// A first shelf that is seen whole with what is over it has no stop of its own: it rests there.
const stopOf = (element: Element, page: Window): number => {
  const over = page.document.querySelector('[data-shelf-over]');
  const rests = over && element.hasAttribute('data-shelf-under') ? over : element;
  const top = rests.getBoundingClientRect().top + page.scrollY;
  const margin = pixels(page.getComputedStyle(rests).scrollMarginTop);
  return Math.max(0, Math.min(end(page), top - lead(page) - margin));
};

/** How far the page is past the stop of the element with this id: 0 when it rests there. */
export function offStop(id: string): Cypress.Chainable<number> {
  return measure(`#${id}`, (element, page) => page.scrollY - stopOf(element, page));
}

/** Where the stop of the element with this id is, from the top of the document. */
export function stop(id: string): Cypress.Chainable<number> {
  return measure(`#${id}`, stopOf);
}

/** How far under the lead the top of the element with this id is. */
export function underTheLead(id: string): Cypress.Chainable<number> {
  return measure(`#${id}`, (element, page) => element.getBoundingClientRect().top - lead(page));
}

/** The part of the element with this id that is in view between the lead and the bar, in its pixels. */
export function partInView(
  id: string,
): Cypress.Chainable<{ from: number; to: number; height: number }> {
  return cy
    .get<HTMLElement>(`#${id}`)
    .invoke('map', (_index: number, element: HTMLElement) => {
      const page = element.ownerDocument.defaultView;
      if (!page) throw new Error('It is in no window');
      const { top, height } = element.getBoundingClientRect();
      const from = Math.max(0, lead(page) - top);
      return { from, to: Math.min(height, page.innerHeight - bar(page) - top), height };
    })
    .invoke('get', 0) as Cypress.Chainable<{ from: number; to: number; height: number }>;
}

/** How many places on the page a flick may not pass (`scroll-snap-stop: always`). */
export function stopsNoFlickPasses(): Cypress.Chainable<number> {
  return measure('html', (root, page) => {
    const marks = [...root.querySelectorAll('[data-shelf-over], [data-shelf]')].flatMap((one) =>
      ['', '::before', '::after'].map((part) => page.getComputedStyle(one, part)),
    );
    return marks.filter((mark) => mark.scrollSnapStop === 'always').length;
  });
}

/**
 * Which shelves, counted from 0, are no place for the page to rest just now, and how many ends of what
 * is taller than the window are one.
 */
export function placesToRest(): Cypress.Chainable<PlacesToRest> {
  return root()
    .invoke('map', (_index: number, element: HTMLElement) => placesToRestOf(element.ownerDocument))
    .invoke('get', 0) as Cypress.Chainable<PlacesToRest>;
}

/** The same as it was while the finger of a test was still moving the page. */
export function placesToRestUnderTheFinger(): Cypress.Chainable<PlacesToRest> {
  return cy.window().its('placesToRest') as unknown as Cypress.Chainable<PlacesToRest>;
}

/** Which shelves, counted from 0, have their top where one comes to rest: one, or none. */
export function shelvesAtTheLead(): Cypress.Chainable<number[]> {
  return cy
    .get<HTMLElement>('[data-shelf]')
    .invoke('map', (index: number, shelf: HTMLElement) => {
      const page = shelf.ownerDocument.defaultView;
      if (!page) throw new Error('A shelf is in no window');
      return Math.abs(shelf.getBoundingClientRect().top - lead(page)) <= 1 ? index : null;
    })
    .invoke('toArray') as Cypress.Chainable<number[]>;
}

/** Which shelves, counted from 0, have a picture that the browser is to fetch when it comes near. */
export function shelvesWithLatePictures(): Cypress.Chainable<number[]> {
  return cy
    .get<HTMLElement>('[data-shelf]')
    .invoke('map', (index: number, shelf: HTMLElement) =>
      shelf.querySelector('img[loading="lazy"]') ? index : null,
    )
    .invoke('toArray') as Cypress.Chainable<number[]>;
}

/** How far the page is from its end. */
export function offEnd(): Cypress.Chainable<number> {
  return measure('html', (_root, page) => page.scrollY - end(page));
}

/** A shelf's height as a share of the room between the header and the bar. */
export function shareOfTheRoom(name: ShelfName): Cypress.Chainable<number> {
  return measure(`#${SHELF_IDS[name]}`, (element, page) => {
    return element.getBoundingClientRect().height / room(page);
  });
}

/** How many lines a shelf's title takes. */
export function titleLines(name: ShelfName): Cypress.Chainable<number> {
  return measure(`#${SHELF_IDS[name]} .shelf-line h2`, (title, page) =>
    Math.round(
      title.getBoundingClientRect().height / pixels(page.getComputedStyle(title).lineHeight),
    ),
  );
}

/** The share of its full size at which a shelf's stage is drawn. */
export function stageZoom(name: ShelfName): Cypress.Chainable<number> {
  return measure(`#${SHELF_IDS[name]} .shelf-stage`, (stage, page) =>
    Number(page.getComputedStyle(stage).zoom),
  );
}

/** Whether all of a thing shows between the header and the bar. */
export function showsInFull(
  target: Cypress.Chainable<JQuery<HTMLElement>>,
): Cypress.Chainable<boolean> {
  return target
    .invoke('map', (_index: number, element: HTMLElement) => {
      const page = element.ownerDocument.defaultView;
      if (!page) throw new Error('It is in no window');
      const header = page.document.querySelector('header.site-header');
      const { top, bottom } = element.getBoundingClientRect();
      return (
        top >= (header?.getBoundingClientRect().bottom ?? 0) - 0.5 &&
        bottom <= page.innerHeight - bar(page) + 0.5
      );
    })
    .invoke('get', 0) as Cypress.Chainable<boolean>;
}

/** A shelf's height with the gap under it, as a share of the room. */
export function shareWithItsGap(name: ShelfName): Cypress.Chainable<number> {
  return measure(`#${SHELF_IDS[name]}`, (element, page) => {
    const gap = pixels(page.getComputedStyle(element.parentElement as Element).rowGap);
    return (element.getBoundingClientRect().height + gap) / room(page);
  });
}

/**
 * How much room the cards of a deck that show have, in pixels, once nothing is moving: between their
 * title line and the highest of them, and between the lowest and the next shelf. Less than nothing is
 * a card that lies over a line. `cutBelow` says whether the stage would cut off a card that reached
 * past its foot.
 */
export function roomRoundTheCards(
  name: ShelfName,
): Cypress.Chainable<{ underTheLine: number; aboveTheNext: number; cutBelow: boolean }> {
  waitForRest();
  return cy.getOne<HTMLElement>(`#${SHELF_IDS[name]}`).then(($shelf) => {
    const holder = $shelf[0];
    const line = holder?.querySelector('.shelf-line')?.getBoundingClientRect();
    const stage = holder?.querySelector('.deck-stage');
    const page = holder?.ownerDocument.defaultView;
    // The next shelf, and not what comes next in the markup: a deck's scripts stand after it.
    const shelves = [
      ...(holder?.closest('[data-shelves]')?.querySelectorAll('[data-shelf]') ?? []),
    ];
    const next = shelves[shelves.findIndex((one) => one === holder) + 1]?.getBoundingClientRect();
    if (!holder || !line || !stage || !next || !page)
      throw new Error(`${name} is no shelf with a deck and another under it`);
    const cards = [
      ...holder.querySelectorAll('[data-deck-card]:not([data-pos="out"]) article'),
    ].map((card) => card.getBoundingClientRect());
    return {
      underTheLine: Math.min(...cards.map((card) => card.top - line.bottom)),
      aboveTheNext: Math.min(...cards.map((card) => next.top - card.bottom)),
      cutBelow: page.getComputedStyle(stage).overflowY !== 'visible',
    };
  });
}

/** How far the top of a shelf's stage is below the top of the bar: 0 or more, and none of it shows. */
export function stageBelowTheBar(name: ShelfName): Cypress.Chainable<number> {
  return measure(
    `#${SHELF_IDS[name]} .shelf-stage`,
    (stage, page) => stage.getBoundingClientRect().top - (page.innerHeight - bar(page)),
  );
}

/** How faint a shelf's stage is: '1' at its full strength. */
export function stageOpacity(name: ShelfName): Cypress.Chainable<number> {
  return measure(`#${SHELF_IDS[name]} .shelf-stage`, (stage, page) =>
    Number(page.getComputedStyle(stage).opacity),
  );
}

/** The things on the page that `Tab` goes to, in their order. */
export function tabStops(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get<HTMLElement>('a[href], button').filter((_index, one) => {
    const page = one.ownerDocument.defaultView;
    return (
      one.tabIndex >= 0 &&
      one.getClientRects().length > 0 &&
      page?.getComputedStyle(one).visibility === 'visible'
    );
  });
}

/** One of them, counted from 0. */
export function tabStop(index: number): Cypress.Chainable<JQuery<HTMLElement>> {
  return tabStops().eq(index);
}

/**
 * What has the focus, if it is out of sight: under the header or the bar, or for a thing in the header
 * out of the window. Nothing where all of it is in sight.
 */
export function focusOutOfSight(): Cypress.Chainable<string> {
  return cy
    .focused()
    .invoke('map', (_index: number, element: HTMLElement) => {
      const page = element.ownerDocument.defaultView;
      if (!page) throw new Error('It is in no window');
      const header = page.document.querySelector('header.site-header');
      const { top, bottom } = element.getBoundingClientRect();
      const inMain = element.closest('main, footer') !== null;
      const from = inMain ? (header?.getBoundingClientRect().bottom ?? 0) : 0;
      const to = page.innerHeight - bar(page);
      // As much as the script lets be out of sight (`isWhole` in src/lib/shelves.ts).
      const spare = 1 + (bottom - top) * 0.005;
      const seen = top >= from - spare && bottom <= to + spare;
      return seen ? '' : `${element.outerHTML.slice(0, 80)} at ${top} to ${bottom}`;
    })
    .invoke('get', 0) as Cypress.Chainable<string>;
}

/** Whatever has the focus. */
export function focused(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.focused();
}

/** Whether the page is not paged, or shows all of a thing between the header and the bar. */
export function clearOrNotPaged(
  target: Cypress.Chainable<JQuery<HTMLElement>>,
): Cypress.Chainable<boolean> {
  return target
    .invoke('map', (_index: number, element: HTMLElement) => {
      const page = element.ownerDocument.defaultView;
      if (!page) throw new Error('It is in no window');
      const paged = page.document.documentElement.hasAttribute('data-paged');
      return !paged || element.getBoundingClientRect().bottom <= page.innerHeight - bar(page) + 0.5;
    })
    .invoke('get', 0) as Cypress.Chainable<boolean>;
}

/** How far below the bar's top edge the foot of the introduction is: nothing or less when clear. */
export function introductionUnderTheBar(): Cypress.Chainable<number> {
  return measure('#introduction', (element, page) => {
    return element.getBoundingClientRect().bottom - (page.innerHeight - bar(page));
  });
}

/** How far a thing reaches under the bar at the foot of the window: nothing or less when clear. */
export function underTheBar(
  target: Cypress.Chainable<JQuery<HTMLElement>>,
): Cypress.Chainable<number> {
  return target
    .invoke('map', (_index: number, element: HTMLElement) => {
      const page = element.ownerDocument.defaultView;
      if (!page) throw new Error('It is in no window');
      return element.getBoundingClientRect().bottom - (page.innerHeight - bar(page));
    })
    .invoke('get', 0) as Cypress.Chainable<number>;
}

/** The opacity and the scale of the introduction and of every stage, from the top down. */
export function looks(): Cypress.Chainable<string[]> {
  return cy
    .get<HTMLElement>('[data-shelf-over], .shelf-stage')
    .invoke('map', (_index: number, element: HTMLElement) => {
      const page = element.ownerDocument.defaultView;
      if (!page) throw new Error('A stage is in no window');
      const { opacity, scale } = page.getComputedStyle(element);
      return `${opacity} ${scale}`;
    })
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** Whether a finger moves the page a shelf at a time, and not as any other page. */
export function swiped(): Cypress.Chainable<boolean> {
  return root().invoke('is', '[data-swiped]') as unknown as Cypress.Chainable<boolean>;
}

/**
 * What stands over the first shelf, and the shelves, for an action that makes a page before its
 * scripts run what a test needs it to be.
 */
export function standing(page: Document): { over: HTMLElement | null; shelves: HTMLElement[] } {
  const over = page.querySelector<HTMLElement>('[data-shelf-over]');
  return { over, shelves: [...page.querySelectorAll<HTMLElement>('[data-shelf]')] };
}

export function snapping(): Cypress.Chainable<string> {
  return root().invoke('css', 'scroll-snap-type') as unknown as Cypress.Chainable<string>;
}

export function lastShelfChange(): Cypress.Chainable<Noted['lastShelfChange']> {
  return cy.window().its('lastShelfChange' as keyof Window) as unknown as Cypress.Chainable<
    Noted['lastShelfChange']
  >;
}

/** How far down the page before this one was when it was left (actions/shelves.ts notes it). */
export function leftAt(): Cypress.Chainable<number> {
  return cy
    .window()
    .its('sessionStorage')
    .invoke('getItem', 'left-at')
    .then((value) => Number((value as unknown as string | null) ?? Number.NaN));
}

export function wheelsTaken(): Cypress.Chainable<number> {
  return cy.window().its('wheelsTaken' as keyof Window) as unknown as Cypress.Chainable<number>;
}

/** The furthest that the page has gone back up from one frame to the next, since its way was noted. */
export function furthestBack(): Cypress.Chainable<number> {
  return cy.window().then(({ way = [] }: Noted) => {
    if (way.length < 2) throw new Error('The way of the page has not been noted');
    return Math.max(...way.slice(1).map(({ at }, index) => (way[index]?.at ?? at) - at));
  });
}

/** How far down the first frame of a glide took the page, since its way was noted. */
export function firstStepOfAGlide(): Cypress.Chainable<number> {
  return cy.window().then(({ way = [] }: Noted) => {
    const first = way.findIndex(({ gliding }) => gliding);
    const [before, after] = [way[first - 1], way[first]];
    if (!before || !after) throw new Error('The page was not seen to begin a glide');
    return after.at - before.at;
  });
}

/** How many times the page has asked the browser for a scroll, since the moves were watched. */
export function movesAsked(): Cypress.Chainable<number> {
  return cy.get<Cypress.Agent<sinon.SinonSpy>>('@moves').its('callCount');
}

/** Where the last of those moves was to go, and how: the options given to `scrollTo`. */
export function lastMove(): Cypress.Chainable<ScrollToOptions> {
  return cy
    .get<Cypress.Agent<sinon.SinonSpy>>('@moves')
    .its('lastCall.args.0') as unknown as Cypress.Chainable<ScrollToOptions>;
}
