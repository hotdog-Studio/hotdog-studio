// A page of shelves: where it rests, which shelf it is on, what its rail says and how large its
// stages are drawn.
import type { Noted } from '../support/shelf-notes';
import * as read from './read';
import * as sitePage from './site';

export type ShelfName = 'Built and shipped' | 'Side projects' | 'Latest photos';

export const SHELF_IDS: Record<ShelfName, string> = {
  'Built and shipped': 'built-and-shipped',
  'Side projects': 'side-projects',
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

const stopOf = (element: Element, page: Window): number => {
  const top = element.getBoundingClientRect().top + page.scrollY;
  const margin = pixels(page.getComputedStyle(element).scrollMarginTop);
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

/** How far the page is from its end. */
export function offEnd(): Cypress.Chainable<number> {
  return measure('html', (_root, page) => page.scrollY - end(page));
}

export function scrolled(): Cypress.Chainable<number> {
  return cy.window().its('scrollY');
}

/** A shelf's height as a share of the room between the header's lead and the bar. */
export function shareOfTheRoom(name: ShelfName): Cypress.Chainable<number> {
  return measure(`#${SHELF_IDS[name]}`, (element, page) => {
    return element.getBoundingClientRect().height / (page.innerHeight - lead(page) - bar(page));
  });
}

/** The share of its full size at which a shelf's stage is drawn. */
export function stageZoom(name: ShelfName): Cypress.Chainable<number> {
  return measure(`#${SHELF_IDS[name]} .shelf-stage`, (stage, page) =>
    Number(page.getComputedStyle(stage).zoom),
  );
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

/** How many times the page has asked to be scrolled, since the moves were watched. */
export function movesAsked(): Cypress.Chainable<number> {
  return cy.get<Cypress.Agent<sinon.SinonSpy>>('@moves').its('callCount');
}

/** Where the last of those moves was to go, and how: the options given to `scrollTo`. */
export function lastMove(): Cypress.Chainable<ScrollToOptions> {
  return cy
    .get<Cypress.Agent<sinon.SinonSpy>>('@moves')
    .its('lastCall.args.0') as unknown as Cypress.Chainable<ScrollToOptions>;
}
