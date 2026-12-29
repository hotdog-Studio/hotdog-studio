// The home page: the open-to-work banner, the hero, the product cards, the side projects and the
// latest photos. What the two decks of cards do is in deck.ts.
import * as read from './read';
import * as sitePage from './site';

// The hero is the region its own heading names: the fixture site's name.
function hero(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Thomas Southcott');
}

function latestPhotos(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Latest photos');
}

/** The banner's message: the tag before it is for the eye alone. */
export function bannerText(): Cypress.Chainable<string> {
  return read.text(sitePage.region('Open to work').findOne<HTMLElement>('p'));
}

/** A link in the hero, by its exact name. */
export function heroLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return hero().oneByRole('link', { name });
}

function shipped(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Built and shipped');
}

export function shippedProductNames(): Cypress.Chainable<string[]> {
  return read.texts(shipped().getByRole('heading').filter<HTMLElement>('h3'));
}

export function shippedProductLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return shipped().oneByRole('link', { name });
}

function sideProjects(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Side projects');
}

// The links of the cards, and not the one in the shelf's title line.
function sideProjectLinks(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sideProjects().oneByRole('list').getByRole('link');
}

export function sideProjectNames(): Cypress.Chainable<string[]> {
  return read.texts(sideProjectLinks());
}

export function sideProjectTargets(): Cypress.Chainable<string[]> {
  return read.attributes(sideProjectLinks(), 'href');
}

/** Any paragraph under Latest photos: there is none. */
export function latestPhotosParagraphs(): Cypress.Chainable<JQuery<HTMLElement>> {
  return latestPhotos().find<HTMLElement>('p');
}

/** The row of the latest photos, on a page that is still being read. */
export function latestRow(page: Document): Element | null {
  return page.querySelector('#latest-photos .photo-grid--row');
}

export function latestThumbnailHrefs(): Cypress.Chainable<string[]> {
  return read.attributes(latestPhotos().getByRole('list').getByRole('link'), 'href');
}
