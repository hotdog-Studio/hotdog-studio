// What a visitor does on a product page.
import * as productPage from '../pages/product';
import { watchNextClick } from '../support/default-action';
import * as siteActions from './site';

// The hash, where there is one, is a screenshot's id: the address of that picture on its own.
export function visit(slug: string, hash?: string): void {
  siteActions.visit(`/products/${slug}${hash === undefined ? '' : `#${hash}`}`);
}

export function openScreenshot(position: number): void {
  productPage.screenshotLink(position).click();
}

/**
 * Gives each file that the screenshots' links offer the viewer an address that nothing has asked for
 * yet, so that what the viewer then fetches does not hang on what the browser's cache holds.
 */
export function readdressViewerFiles(count: number): void {
  const mark = `?fresh=${Date.now()}`;
  for (let position = 1; position <= count; position += 1) {
    productPage.screenshotLink(position).then(($link) => {
      const data = $link[0]?.dataset ?? {};
      for (const list of ['avif', 'webp']) {
        data[list] = data[list]?.replace(/ (\d+w)/g, `${mark} $1`);
      }
    });
  }
}

// A Ctrl+click, watched, so that productPage can say what became of it.
export function ctrlClickScreenshot(position: number): void {
  watchNextClick();
  productPage.screenshotLink(position).click({ ctrlKey: true });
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
