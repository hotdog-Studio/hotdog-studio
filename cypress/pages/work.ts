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

// Every element that mentions `text`, in any case and with anything round it: the loose match is the
// stronger one for a check that there are none.
export function textMentions(text: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getByText(text, { exact: false });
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
