// The 404 page: one sentence, and the links that lead back into the site.
import * as read from './read';
import * as sitePage from './site';

// Every link in main, in page order.
function links(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().getByRole('link');
}

// The one paragraph in main. A selector, because a paragraph has no name to find it by.
export function message(): Cypress.Chainable<string> {
  return read.text(sitePage.main().findOne<HTMLElement>('p'));
}

export function linkNames(): Cypress.Chainable<string[]> {
  return read.texts(links());
}

export function linkAddresses(): Cypress.Chainable<string[]> {
  return read.attributes(links(), 'href');
}

// Each link's drawn height.
export function linkHeights(): Cypress.Chainable<number[]> {
  return links().then(($links) => $links.toArray().map((link) => read.box(Cypress.$(link)).height));
}

export function link(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().oneByRole('link', { name });
}
