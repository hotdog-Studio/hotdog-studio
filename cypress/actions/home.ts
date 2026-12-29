// What a visitor does on the home page.
import type { DeckName } from '../pages/deck';
import * as homePage from '../pages/home';
import * as shelvesPage from '../pages/shelves';
import * as deckActions from './deck';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/');
}

/**
 * The home page as an album of six photos or more has it: the row of the latest photos is filled up
 * to six with its own, once the page is read, which is before its scripts run.
 */
export function visitWithSixLatestPhotos(): void {
  cy.visit('/', {
    onBeforeLoad: (page) => {
      const fill = (): void => {
        const row = homePage.latestRow(page.document);
        const own = [...(row?.children ?? [])];
        if (!row || own.length === 0) throw new Error('The page has no latest photos');
        for (let at = own.length; at < 6; at += 1) {
          row.append(own[at % own.length]?.cloneNode(true) as Element);
        }
      };
      page.document.addEventListener('readystatechange', fill, { once: true });
    },
  });
}

// A click on a card of a deck: its shelf at its stop first, and the card in front, which a card that
// takes the focus comes to. The click is on the card, as its face may cover the link's own words.
function openCard(deck: DeckName, name: string): void {
  siteActions.jumpTo(shelvesPage.SHELF_IDS[deck]);
  deckActions.focusCard(deck, name);
  deckActions.clickCard(deck, name);
}

export function openShippedProduct(name: string): void {
  openCard('Built and shipped', name);
}

export function openSideProject(name: string): void {
  openCard('Side projects', name);
}
