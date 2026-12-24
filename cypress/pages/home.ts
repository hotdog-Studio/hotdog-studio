// The home page: the open-to-work banner, the hero, the featured work, the product cards and the
// latest photos.
import * as read from './read';

function region(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name });
}

// The hero is the region its own heading names: the fixture site's name.
function hero(): Cypress.Chainable<JQuery<HTMLElement>> {
  return region('Thomas Southcott');
}

function featured(): Cypress.Chainable<JQuery<HTMLElement>> {
  return region('Featured work');
}

function latestPhotos(): Cypress.Chainable<JQuery<HTMLElement>> {
  return region('Latest photos');
}

export function bannerText(): Cypress.Chainable<string> {
  return read.text(region('Open to work'));
}

export function featuredTitles(): Cypress.Chainable<string[]> {
  return read.texts(featured().getByRole('heading').filter<HTMLElement>('h3'));
}

export function featuredBadges(): Cypress.Chainable<string[]> {
  return read.texts(featured().find('.source-badge'));
}

export function featuredLink(title: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return featured().oneByRole('link', { name: title });
}

/** A link in the hero, by its exact name. */
export function heroLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return hero().oneByRole('link', { name });
}

function shipped(): Cypress.Chainable<JQuery<HTMLElement>> {
  return region('Built and shipped');
}

export function shippedProductNames(): Cypress.Chainable<string[]> {
  return read.texts(shipped().getByRole('heading').filter<HTMLElement>('h3'));
}

export function shippedProductLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return shipped().oneByRole('link', { name });
}

export function latestPhotosLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return latestPhotos().oneByRole('link', { name });
}

export function latestThumbnailHrefs(): Cypress.Chainable<string[]> {
  return read.attributes(latestPhotos().getByRole('list').getByRole('link'), 'href');
}
