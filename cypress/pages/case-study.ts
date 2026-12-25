// A case-study page: the header with its facts and links, the source block and the Markdown body.
import * as read from './read';
import * as sitePage from './site';

function source(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'Source' });
}

// The body is the page's one article. A "## line" inside a code sample is text, not a heading.
function body(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('article');
}

export function sourceText(): Cypress.Chainable<string> {
  return read.text(source());
}

export function sourceLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return source().oneByRole('link', { name });
}

export function sourceImage(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return source().oneByRole('img', { name });
}

// A link anywhere on the page, in `main` or out of it.
export function pageLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('link', { name });
}

export function mainLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().oneByRole('link', { name });
}

// Any link in `main` that offers a repository, however it words it.
export function repositoryLinks(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().getByRole('link', { name: /repositor/i });
}

export function mainText(text: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().oneByText(text);
}

export function terms(): Cypress.Chainable<string[]> {
  return read.texts(sitePage.main().getByRole('term'));
}

export function definitions(): Cypress.Chainable<string[]> {
  return read.texts(sitePage.main().getByRole('definition'));
}

export function stackNames(): Cypress.Chainable<string[]> {
  return read.texts(sitePage.main().oneByRole('list', { name: 'Stack' }).getByRole('listitem'));
}

// The body's h2 headings. A role query first and then the tag, as for sitePage.h1Texts().
export function sectionTitles(): Cypress.Chainable<string[]> {
  return read.texts(body().getByRole('heading').filter<HTMLElement>('h2'));
}

// The first token the build's highlighter marked. A selector, because a token has no role.
export function firstHighlightedToken(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get<HTMLElement>('article.prose pre code .token').first();
}

export function firstCodeBlock(): Cypress.Chainable<JQuery<HTMLElement>> {
  return body().find<HTMLElement>('pre').first();
}

// Whether the block's longest line is wider than the block, so that it has something to scroll.
export function firstCodeBlockOverflows(): Cypress.Chainable<boolean> {
  return firstCodeBlock()
    .its(0)
    .then((block: HTMLElement) => block.scrollWidth > block.clientWidth);
}

// The box the build puts round a table. A selector, because it has no role or name.
export function firstTableBox(): Cypress.Chainable<JQuery<HTMLElement>> {
  return body().find<HTMLElement>('.table-scroll').first();
}

// Whether the table is wider than its box, so that the box has something to scroll.
export function firstTableBoxOverflows(): Cypress.Chainable<boolean> {
  return firstTableBox()
    .its(0)
    .then((box: HTMLElement) => box.scrollWidth > box.clientWidth);
}

// The computed alignment of each heading cell of the first table, then of each cell of its first row.
export function firstTableAlignments(): Cypress.Chainable<string[]> {
  return firstTableBox()
    .find<HTMLElement>('thead th, tbody tr:first-child td')
    .invoke('map', (_index: number, cell: HTMLElement) => Cypress.$(cell).css('text-align'))
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

export function bodyImages(): Cypress.Chainable<JQuery<HTMLElement>> {
  return body().find<HTMLElement>('img');
}

export function bodyImageAddresses(): Cypress.Chainable<string[]> {
  return read.attributes(bodyImages(), 'src');
}
