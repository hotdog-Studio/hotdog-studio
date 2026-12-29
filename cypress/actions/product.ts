// What a visitor does on a product page.
import * as productPage from '../pages/product';
import * as siteActions from './site';

export function visit(slug: string): void {
  siteActions.visit(`/products/${slug}`);
}

/** A click at the top of another product's cartridge, on its emblem's band and not on its title. */
export function openMoreProductByItsCartridge(name: string): void {
  productPage.moreProductCartridge(name).click('top');
}

export function focusMoreProduct(name: string): void {
  productPage.moreProductLink(name).focus();
}

/** Ends the transition by which another product's cartridge is rising. */
export function finishMoreProductRise(name: string): void {
  productPage.moreProductCartridge(name).then(($cartridge) => {
    for (const animation of $cartridge[0]?.getAnimations() ?? []) animation.finish();
  });
}
