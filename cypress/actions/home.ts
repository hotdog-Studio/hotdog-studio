// What a visitor does on the home page.
import type { DeckName } from '../pages/deck';
import * as shelvesPage from '../pages/shelves';
import * as deckActions from './deck';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/');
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
