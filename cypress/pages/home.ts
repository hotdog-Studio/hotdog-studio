// The home page: the open-to-work banner, the hero, the featured work, the Reel Raffle card and the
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

export function reelRaffleLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return region('Built and shipped').oneByRole('link', { name });
}

export function latestPhotosLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return latestPhotos().oneByRole('link', { name });
}

export function latestThumbnailHrefs(): Cypress.Chainable<string[]> {
  return (
    latestPhotos()
      .getByRole('list')
      .getByRole('link')
      // An empty string, because jQuery's map() drops a null and the list would come up short.
      .invoke('map', (_index: number, link: HTMLElement) => link.getAttribute('href') ?? '')
      .invoke('toArray') as Cypress.Chainable<string[]>
  );
}

// The text colour of the page, as computed.
export function bodyColour(): Cypress.Chainable<string> {
  return cy.getOne('body').invoke('css', 'color');
}
