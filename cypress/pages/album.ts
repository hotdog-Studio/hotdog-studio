// An album page: the title, the month and count, and the grid of thumbnails.
import { nextClickWasLeftToTheBrowser } from '../support/default-action';
import { asked } from './deck';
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

export function thumbnails(): Cypress.Chainable<JQuery<HTMLElement>> {
  return grid().getByRole('link');
}

// Positions are counted as a visitor counts them. Cypress counts from 0 and takes a negative number
// from the end, so without the check photo 0 would be the last one.
function at(
  photos: Cypress.Chainable<JQuery<HTMLElement>>,
  position: number,
): Cypress.Chainable<JQuery<HTMLElement>> {
  if (!Number.isInteger(position) || position < 1) {
    throw new Error(`Positions count from 1: there is no photo ${position}`);
  }
  return photos.eq(position - 1);
}

export function thumbnail(position: number): Cypress.Chainable<JQuery<HTMLElement>> {
  return at(thumbnails(), position);
}

// The thumbnail's `id`, which is also the hash that opens its photo.
export function photoId(position: number): Cypress.Chainable<string> {
  return thumbnail(position).its(0).its('id');
}

// Whether the click that albumActions.ctrlClickPhoto() made was left alone by the page.
export function lastClickWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return nextClickWasLeftToTheBrowser();
}

// One entry per image, in order, so that comparing the list also checks how many there are. An image
// with no alt gives '', because jQuery's map() would drop a null and shorten the list.
export function photoAlts(): Cypress.Chainable<string[]> {
  return images()
    .invoke('map', (_index: number, image: HTMLElement) => image.getAttribute('alt') ?? '')
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

export function photo(position: number): Cypress.Chainable<JQuery<HTMLElement>> {
  return at(images(), position);
}

/** What the grid's picture of a photo offers the browser, the photo being named by its alt text. */
export function photoRequest(alt: string): Cypress.Chainable<string> {
  return grid()
    .findOne<HTMLElement>(`picture:has(img[alt="${alt}"])`)
    .invoke('map', (_index: number, picture: HTMLElement) => asked(picture, ':scope'))
    .invoke('get', 0) as unknown as Cypress.Chainable<string>;
}

// The format the browser drew a photo in, 'avif' or 'webp': the ending of the address it chose.
export function photoFormat(position: number): Cypress.Chainable<string> {
  return photo(position)
    .its(0)
    .then((image: HTMLElement) => (image as HTMLImageElement).currentSrc.split('.').at(-1) ?? '');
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
