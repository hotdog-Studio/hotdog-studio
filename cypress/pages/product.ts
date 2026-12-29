// A product page: the header with its button and links, the screenshots, the body, the source
// panel and the More products cartridges.
import * as cartMorePage from './cart-more';
import * as read from './read';
import * as sitePage from './site';

// The body, the stack list and the source panel are the ones a case study has.
export {
  repositoryLinks,
  sectionTitles,
  sourceImage,
  sourceLink,
  sourceText,
  stackNames,
} from './case-study';

// The page's own header, inside `main`. A selector: only the site's header has the banner role.
function header(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().findOne<HTMLElement>('header');
}

function screenshots(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'Screenshots' });
}

function moreProducts(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'More products' });
}

export function kind(): Cypress.Chainable<string> {
  return read.text(header().findOne<HTMLElement>('.kind'));
}

export function tagline(): Cypress.Chainable<string> {
  return read.text(header().findOne<HTMLElement>('.tagline'));
}

export function summary(): Cypress.Chainable<string> {
  return read.text(header().findOne<HTMLElement>('.summary'));
}

export function headerLinkNames(): Cypress.Chainable<string[]> {
  return read.texts(header().getByRole('link'));
}

export function headerLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return header().oneByRole('link', { name });
}

export function sourceBadge(): Cypress.Chainable<string> {
  return read.text(header().findOne<HTMLElement>('.source-badge'));
}

// One entry per screenshot, the lead first.
export function screenshotAlts(): Cypress.Chainable<string[]> {
  return read.attributes(screenshots().getByRole('img'), 'alt');
}

// Where each screenshot's link leads, the lead's first.
export function screenshotTargets(): Cypress.Chainable<string[]> {
  return read.attributes(screenshots().getByRole('link'), 'href');
}

export function captions(): Cypress.Chainable<string[]> {
  return read.texts(screenshots().find<HTMLElement>('figcaption'));
}

// How wide the picture is that the browser loaded for the lead: 0 until it has one.
export function leadNaturalWidth(): Cypress.Chainable<number> {
  return screenshots().findOne<HTMLImageElement>('.lead img').its(0).its('naturalWidth');
}

export function leadBox(): Cypress.Chainable<read.Box> {
  return screenshots()
    .findOne<HTMLElement>('.lead img')
    .then(($image) => read.box($image));
}

// How the lead's picture is fitted into its box: `contain` keeps the picture's shape where the
// box has another.
export function leadFit(): Cypress.Chainable<string> {
  return screenshots().findOne<HTMLElement>('.lead img').invoke('css', 'object-fit');
}

// The gallery lists: one on a page with several screenshots, none on a page with one.
export function galleries(): Cypress.Chainable<JQuery<HTMLElement>> {
  return screenshots().find<HTMLElement>('ul');
}

// The shape of each gallery tile, which is the link round the picture.
export function galleryTileShapes(): Cypress.Chainable<number[]> {
  return screenshots()
    .find<HTMLElement>('.gallery a')
    .then(($tiles) => $tiles.toArray().map(read.shape));
}

export function moreProductNames(): Cypress.Chainable<string[]> {
  return read.texts(moreProducts().getByRole('link'));
}

export function moreProductLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return moreProducts().oneByRole('link', { name });
}

export const moreProductCartridges = () => cartMorePage.cartridges(moreProducts());

export const moreProductCartridge = (name: string) => cartMorePage.cartridge(moreProducts(), name);

export const moreProductLift = (name: string) => cartMorePage.lift(moreProducts(), name);
