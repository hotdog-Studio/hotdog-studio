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

/**
 * Brings the foot of a badge's picture into view, which lies below its link: what a script or a screen
 * reader may do.
 */
export function scrollToFootOfBadge(name: string): void {
  productPage.sourceImage(name).then(($badge) => {
    $badge[0]?.scrollIntoView({ block: 'end' });
  });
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
