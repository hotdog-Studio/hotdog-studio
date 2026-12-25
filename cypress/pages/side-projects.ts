// The side-projects page: the sentence under its heading and the list of projects.
import * as read from './read';
import * as sitePage from './site';

function list(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().oneByRole('list');
}

export function names(): Cypress.Chainable<string[]> {
  return read.texts(list().getByRole('link'));
}

export function descriptions(): Cypress.Chainable<string[]> {
  return read.texts(list().getByRole('listitem').find<HTMLElement>('p'));
}

export function itemLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return list().oneByRole('link', { name });
}

// A selector, because where the paragraph sits is the point: straight after the h1.
export function introText(): Cypress.Chainable<string> {
  return read.text(sitePage.main().findOne<HTMLElement>('h1 + p'));
}
