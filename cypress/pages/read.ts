// What a page reads from an element: its text, or its box.
//
// Text is as a reader sees it: the old assertions collapsed runs of whitespace and trimmed the ends,
// and Cypress does neither. The text reads are built from .invoke(), so Cypress retries each with its
// query.

export type Box = { x: number; y: number; width: number; height: number };

export const collapse = (value: string): string => value.replace(/\s+/g, ' ').trim();

// collapse(), as a chain that Cypress can retry.
export function text(element: Cypress.Chainable<JQuery<HTMLElement>>): Cypress.Chainable<string> {
  return element.invoke('text').invoke('replace', /\s+/g, ' ').invoke('trim');
}

// One string per element, so that comparing the list also checks how many there are.
export function texts(
  elements: Cypress.Chainable<JQuery<HTMLElement>>,
): Cypress.Chainable<string[]> {
  return elements
    .invoke('map', (_index: number, element: HTMLElement) => collapse(element.textContent ?? ''))
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

// Where an element is drawn on the page. It throws if the element isn't laid out at all.
export function box($element: JQuery<HTMLElement>): Box {
  const element = $element[0];
  if (element === undefined || element.getClientRects().length === 0) {
    throw new Error(`${Cypress.dom.stringify($element, 'short')} has no box`);
  }
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

// An element's width over its height, as drawn: 1.6 for a 16:10 box.
export function shape(element: HTMLElement): number {
  const { width, height } = element.getBoundingClientRect();
  return width / height;
}

// Whether what an element holds is wider than the element, so that it has something to scroll.
export function overflows(
  element: Cypress.Chainable<JQuery<HTMLElement>>,
): Cypress.Chainable<boolean> {
  return element.its(0).then((box: HTMLElement) => box.scrollWidth > box.clientWidth);
}

// One value per element, so that comparing the list also checks how many there are. An empty string
// for a missing attribute, because jQuery's map() drops a null and the list would come up short.
export function attributes(
  elements: Cypress.Chainable<JQuery<HTMLElement>>,
  name: string,
): Cypress.Chainable<string[]> {
  return elements
    .invoke('map', (_index: number, element: HTMLElement) => element.getAttribute(name) ?? '')
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** The window that an element is in. */
export function inPage(element: Element): Window {
  const page = element.ownerDocument.defaultView;
  if (!page) throw new Error('The element is in no window');
  return page;
}

/**
 * Whatever `take` says of one element, taken again for as long as an assertion asks. It is wrapped,
 * because jQuery's map() drops a null and flattens a list.
 */
export function reading<T>(
  element: Cypress.Chainable<JQuery<HTMLElement>>,
  take: (found: HTMLElement) => T,
): Cypress.Chainable<T> {
  return element
    .invoke('map', (_index: number, found: HTMLElement) => ({ value: take(found) }))
    .invoke('get', 0)
    .its('value') as unknown as Cypress.Chainable<T>;
}
