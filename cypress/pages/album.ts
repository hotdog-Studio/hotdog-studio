// An album page: the title, the month and count, and the grid of thumbnails.
import * as read from './read';
import * as servedPage from './served';
import * as sitePage from './site';

function grid(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('list', { name: 'Photos' });
}

function images(): Cypress.Chainable<JQuery<HTMLElement>> {
  return grid().getByRole('img');
}

export function metaText(): Cypress.Chainable<string> {
  return read.text(sitePage.main().findOne<HTMLElement>('.meta'));
}

// One entry per image, in order, so that comparing the list also checks how many there are. An image
// with no alt gives '', because jQuery's map() would drop a null and shorten the list.
export function photoAlts(): Cypress.Chainable<string[]> {
  return images()
    .invoke('map', (_index: number, image: HTMLElement) => image.getAttribute('alt') ?? '')
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

export function photo(position: number): Cypress.Chainable<JQuery<HTMLElement>> {
  return images().eq(position - 1);
}

// Where each thumbnail's link points in the page as the server sends it. There is no role query on a
// parsed page, so a selector finds the list by its name.
export function servedThumbnailTargets(slug: string): Cypress.Chainable<string[]> {
  return servedPage
    .html(`/photos/${slug}`)
    .then((document) =>
      Array.from(
        document.querySelectorAll('ul[aria-label="Photos"] a[href]'),
        (link) => link.getAttribute('href') ?? '',
      ),
    );
}
