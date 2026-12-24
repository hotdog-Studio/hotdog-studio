// What a visitor does on the products index.
import * as productsPage from '../pages/products';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/products');
}

export function openProduct(name: string): void {
  productsPage.productLink(name).click();
}
