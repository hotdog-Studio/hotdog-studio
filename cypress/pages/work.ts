// The work index: the case-study cards and the "Other things I build" strip.
import * as read from './read';
import * as sitePage from './site';

type Columns = { x: number; width: number };

function cards(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().getByRole('article');
}

function strip(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'Other things I build' });
}

export function studyTitles(): Cypress.Chainable<string[]> {
  return read.texts(cards().getByRole('heading').filter<HTMLElement>('h2'));
}

export function studyLink(title: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().oneByRole('link', { name: title });
}

// Whether the page's text contains `text`, in any case. The whole page's and not one element's,
// because a check that something is nowhere has to find it however the markup splits it, as in
// `Fixture <em>draft</em> study`, and even where it is hidden.
export function mentions(text: string): Cypress.Chainable<boolean> {
  const wanted = text.replace(/\s+/g, ' ').trim().toLowerCase();
  return read.text(cy.getOne<HTMLElement>('body')).invoke('toLowerCase').invoke('includes', wanted);
}

export function projectNames(): Cypress.Chainable<string[]> {
  return read.texts(strip().getByRole('link'));
}

export function projectLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return strip().oneByRole('link', { name });
}

function columns(element: JQuery<HTMLElement>): Columns {
  const box = element[0]?.getBoundingClientRect();
  return { x: box?.x ?? Number.NaN, width: box?.width ?? Number.NaN };
}

// Where the first case-study card and the first project of the strip sit, taken together so that a
// spec can compare them.
export function firstColumns(): Cypress.Chainable<{ card: Columns; project: Columns }> {
  return cards()
    .first()
    .then((card) =>
      strip()
        .getByRole('listitem')
        .first()
        .then((project) => ({ card: columns(card), project: columns(project) })),
    );
}
