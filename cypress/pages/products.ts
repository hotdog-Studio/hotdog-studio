// The products index: one card for each published product.
import * as read from './read';
import * as sitePage from './site';

function cards(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().getByRole('article');
}

// The article round the heading whose whole name is the product's. The strict query is on the
// heading, and closest() yields at most one element for one.
function card(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('heading', { name }).closest<HTMLElement>('article');
}

export function productNames(): Cypress.Chainable<string[]> {
  return read.texts(cards().getByRole('heading').filter<HTMLElement>('h2'));
}

export function productLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().oneByRole('link', { name });
}

export function cardText(name: string): Cypress.Chainable<string> {
  return read.text(card(name));
}

export function badges(): Cypress.Chainable<string[]> {
  return read.texts(cards().find<HTMLElement>('.source-badge'));
}

// How wide the picture is that the browser loaded for a card: 0 until it has one. A selector,
// because the picture is decoration and has no role.
export function cardImageWidth(name: string): Cypress.Chainable<number> {
  return card(name).findOne<HTMLImageElement>('img').its(0).its('naturalWidth');
}

// The shape each card's picture is drawn in, one entry per card.
export function cardImageShapes(): Cypress.Chainable<number[]> {
  return cards()
    .find<HTMLElement>('img')
    .then(($images) => $images.toArray().map(read.shape));
}
