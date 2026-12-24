// Text as a reader sees it: the old assertions collapsed runs of whitespace and trimmed the ends,
// and Cypress does neither. Built from .invoke(), so Cypress retries each read with its query.

const collapse = (value: string): string => value.replace(/\s+/g, ' ').trim();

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
