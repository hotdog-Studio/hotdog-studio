// What a visitor does on the home page.
import * as homePage from '../pages/home';
import * as deckActions from './deck';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/');
}

// A card behind the front one is covered, so it is brought to the front first, as a visitor would.
export function openShippedProduct(name: string): void {
  deckActions.bringToFront('Built and shipped', name);
  homePage.shippedProductLink(name).click();
}

export function openSideProject(name: string): void {
  deckActions.bringToFront('Side projects', name);
  homePage.sideProjectLink(name).click();
}
