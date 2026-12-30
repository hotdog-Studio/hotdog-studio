// The home page: the open-to-work banner, the hero, the project cards, the side quests and the
// latest photos. What the two decks of cards do is in deck.ts.
import * as read from './read';
import { SHELF_IDS } from './shelves';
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

/**
 * How much narrower the room for each of the hero's paragraphs is than the first row under it, in whole
 * pixels. The room, not the words: a statement may break into even lines.
 */
export function heroTextShortOfTheRow(): Cypress.Chainable<number[]> {
  return read.reading(hero(), (section) => {
    const row = section.ownerDocument.getElementById(SHELF_IDS['Built and shipped']);
    if (!row) throw new Error('There is no row under the hero');
    const across = row.getBoundingClientRect().width;
    return [...section.querySelectorAll('p')].map((paragraph) =>
      Math.round(across - paragraph.getBoundingClientRect().width),
    );
  });
}

function shipped(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Built and shipped');
}

export function shippedProjectNames(): Cypress.Chainable<string[]> {
  return read.texts(shipped().getByRole('heading').filter<HTMLElement>('h3'));
}

export function shippedProjectLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return shipped().oneByRole('link', { name });
}

function sideQuests(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Side quests');
}

// The links of the cards, and not the one in the shelf's title line.
function sideQuestLinks(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sideQuests().oneByRole('list').getByRole('link');
}

export function sideQuestNames(): Cypress.Chainable<string[]> {
  return read.texts(sideQuestLinks());
}

export function sideQuestTargets(): Cypress.Chainable<string[]> {
  return read.attributes(sideQuestLinks(), 'href');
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
