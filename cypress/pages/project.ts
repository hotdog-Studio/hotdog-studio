// A project page: the header with its button and links, the screenshots, the body, the source
// panel and the More projects cartridges.
import { nextClickWasLeftToTheBrowser } from '../support/default-action';
import * as cartMorePage from './cart-more';
import { sourceImage, sourceLink } from './case-study';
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

function moreProjects(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'More projects' });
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

// Positions are counted as a visitor counts them, the lead being the first.
export function screenshotLink(position: number): Cypress.Chainable<JQuery<HTMLElement>> {
  return screenshots()
    .getByRole('link')
    .eq(position - 1);
}

// Every file a screenshot's link offers the viewer, as a full address.
export function viewerFiles(position: number): Cypress.Chainable<string[]> {
  return read.reading(screenshotLink(position), (link) =>
    [link.dataset.avif, link.dataset.webp]
      .join(', ')
      .split(', ')
      .map((candidate) => new URL(candidate.split(' ')[0] ?? '', link.baseURI).href),
  );
}

// Whether each screenshot of the page has its picture, the lead first.
export function screenshotsLoaded(): Cypress.Chainable<boolean[]> {
  return screenshots()
    .getByRole('img')
    .invoke(
      'map',
      (_index: number, image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
    )
    .invoke('toArray') as Cypress.Chainable<boolean[]>;
}

// Whether the click that projectActions.ctrlClickScreenshot() made was left alone by the page.
export function lastClickWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return nextClickWasLeftToTheBrowser();
}

/** The link round the lead screenshot, to the picture at its full size. */
export function leadScreenshotLink(): Cypress.Chainable<JQuery<HTMLElement>> {
  return screenshots().findOne<HTMLElement>('.lead a');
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

// How wide the picture is that came for a badge of the source panel: 0 until one has, and for one
// that never does.
export function badgeNaturalWidth(name: string): Cypress.Chainable<number> {
  return sourceImage(name).its('0.naturalWidth');
}

// Whether the browser has finished with a badge, with a picture or without one.
export function badgeSettled(name: string): Cypress.Chainable<boolean> {
  return sourceImage(name).its('0.complete');
}

// The box of a badge's picture, the link round it, which is the place held for the badge, and where
// what follows the source panel starts: what would move if a badge took another place.
export function badgePlace(
  name: string,
): Cypress.Chainable<{ badge: read.Box; link: read.Box; below: number }> {
  return sourceImage(name).then(($badge) =>
    moreProjects().then(($below) => ({
      badge: read.box($badge),
      link: read.box($badge.closest('a')),
      below: read.box($below).y,
    })),
  );
}

// Whether a pointer finds a badge's link in the middle of its place, and whether it does just under
// the link, where the rest of the picture's box lies, cut off. The badge has to be in view.
export function badgeReach(name: string): Cypress.Chainable<{ inPlace: boolean; under: boolean }> {
  return sourceImage(name).then(($badge) => {
    const link = $badge[0]?.closest('a');
    if (!link) throw new Error('the badge has no link');
    const { x, y, width, height, bottom } = link.getBoundingClientRect();
    const finds = (at: number) =>
      link.contains(link.ownerDocument.elementFromPoint(x + width / 2, at));
    return { inPlace: finds(y + height / 2), under: finds(bottom + 8) };
  });
}

// The source panel's row of links: where the repository's link, a badge's link and the badge's
// picture are drawn.
export function badgeRow(
  name: string,
): Cypress.Chainable<{ repository: read.Box; link: read.Box; picture: read.Box }> {
  return sourceLink('View the repository').then(($repository) =>
    sourceImage(name).then(($badge) => ({
      repository: read.box($repository),
      link: read.box($badge.closest('a')),
      picture: read.box($badge),
    })),
  );
}

// A badge's alternative text as the browser would set it where the picture is, in pixels: the size
// of its type, how wide the text is on one line, how tall that line is, and how tall the letters' own
// line is. Also the height of the picture's box, which is what WebKit judges by, and whether the text
// may break.
export function badgeText(name: string): Cypress.Chainable<{
  size: number;
  width: number;
  lineHeight: number;
  wraps: boolean;
  room: number;
  fontHeight: number;
}> {
  return sourceImage(name).then(($badge) => {
    const badge = $badge[0] as HTMLImageElement;
    const page = badge.ownerDocument;
    const view = page.defaultView;
    const pen = page.createElement('canvas').getContext('2d');
    if (view === null || pen === null) throw new Error('the page cannot measure text');
    const style = view.getComputedStyle(badge);
    pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const set = pen.measureText(badge.alt);
    return {
      size: Number.parseFloat(style.fontSize),
      width: set.width,
      lineHeight: Number.parseFloat(style.lineHeight),
      wraps: style.whiteSpace !== 'nowrap',
      room: badge.clientHeight,
      fontHeight: set.fontBoundingBoxAscent + set.fontBoundingBoxDescent,
    };
  });
}

export function moreProjectNames(): Cypress.Chainable<string[]> {
  return read.texts(moreProjects().getByRole('link'));
}

export function moreProjectLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return moreProjects().oneByRole('link', { name });
}

export const moreProjectCartridges = () => cartMorePage.cartridges(moreProjects());

export const moreProjectCartridge = (name: string) => cartMorePage.cartridge(moreProjects(), name);

export const moreProjectLift = (name: string) => cartMorePage.lift(moreProjects(), name);
