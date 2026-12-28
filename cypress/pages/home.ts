// The home page: the open-to-work banner, the hero, the product cards, the side projects and the
// latest photos.
import * as read from './read';
import * as sitePage from './site';

// The hero is the region its own heading names: the fixture site's name.
function hero(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Thomas Southcott');
}

function latestPhotos(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Latest photos');
}

export function bannerText(): Cypress.Chainable<string> {
  return read.text(sitePage.region('Open to work'));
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

export function sideProjectNames(): Cypress.Chainable<string[]> {
  return read.texts(sideProjects().getByRole('link'));
}

export function sideProjectTargets(): Cypress.Chainable<string[]> {
  return read.attributes(sideProjects().getByRole('link'), 'href');
}

export function sideProjectLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sideProjects().oneByRole('link', { name });
}

type Columns = { x: number; width: number };

function columns(element: JQuery<HTMLElement>): Columns {
  const { x, width } = read.box(element);
  return { x, width };
}

// Where the first product card and the first side project sit, taken together so that a spec can
// compare them.
export function firstColumns(): Cypress.Chainable<{ product: Columns; sideProject: Columns }> {
  return shipped()
    .getByRole('article')
    .first()
    .then((product) =>
      sideProjects()
        .getByRole('listitem')
        .first()
        .then((sideProject) => ({ product: columns(product), sideProject: columns(sideProject) })),
    );
}

export function latestPhotosLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return latestPhotos().oneByRole('link', { name });
}

export function latestThumbnailHrefs(): Cypress.Chainable<string[]> {
  return read.attributes(latestPhotos().getByRole('list').getByRole('link'), 'href');
}
