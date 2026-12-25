// What a visitor does on the home page.
import * as homePage from '../pages/home';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/');
}

export function openShippedProduct(name: string): void {
  homePage.shippedProductLink(name).click();
}
