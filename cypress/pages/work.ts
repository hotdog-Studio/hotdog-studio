// The work index: the case-study cards, the Products strip and the "Other things I build" strip.
import * as read from './read';
import * as sitePage from './site';

type Columns = { x: number; width: number };

function cards(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().getByRole('article');
}

function otherThings(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'Other things I build' });
}

function products(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'Products' });
}

export function studyTitles(): Cypress.Chainable<string[]> {
  return read.texts(cards().getByRole('heading').filter<HTMLElement>('h2'));
}

export function studyLink(title: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().oneByRole('link', { name: title });
}

export function projectNames(): Cypress.Chainable<string[]> {
  return read.texts(otherThings().getByRole('link'));
}

export function projectLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return otherThings().oneByRole('link', { name });
}

function columns(element: JQuery<HTMLElement>): Columns {
  const { x, width } = read.box(element);
  return { x, width };
}

// Where the first case-study card and the first project of the strip sit, taken together so that a
// spec can compare them.
export function firstColumns(): Cypress.Chainable<{ card: Columns; project: Columns }> {
  return cards()
    .first()
    .then((card) =>
      otherThings()
        .getByRole('listitem')
        .first()
        .then((project) => ({ card: columns(card), project: columns(project) })),
    );
}

// The headings of the page's strips, in order. A selector: a card's heading is an h2 too, and only
// a strip's sits straight inside a section.
export function stripHeadings(): Cypress.Chainable<string[]> {
  return read.texts(sitePage.main().find<HTMLElement>('section > h2'));
}

export function productNames(): Cypress.Chainable<string[]> {
  return read.texts(products().getByRole('link'));
}

export function productLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return products().oneByRole('link', { name });
}

export function productSummaries(): Cypress.Chainable<string[]> {
  return read.texts(products().getByRole('listitem').find<HTMLElement>('p'));
}

// Where the first product and the first project of the strip below it sit, taken together so that
// a spec can compare them.
export function firstStripColumns(): Cypress.Chainable<{ product: Columns; project: Columns }> {
  return products()
    .getByRole('listitem')
    .first()
    .then((product) =>
      otherThings()
        .getByRole('listitem')
        .first()
        .then((project) => ({ product: columns(product), project: columns(project) })),
    );
}
