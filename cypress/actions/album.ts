// What a visitor does on an album page.
import * as albumPage from '../pages/album';
import * as polaroidsPage from '../pages/polaroids';
import { watchNextClick } from '../support/default-action';
import * as siteActions from './site';

// The hash, where there is one, is a photo's id: the address of that photo on its own.
export function visit(slug: string, hash?: string): void {
  siteActions.visit(`/photos/${slug}${hash === undefined ? '' : `#${hash}`}`);
}

export function openPhoto(position: number): void {
  albumPage.thumbnail(position).click();
}

// A click on the paper under the photo. It is made on the polaroid, so that it lands on whatever
// lies on top there, as a visitor's does.
export function openPhotoFromMargin(position: number): void {
  polaroidsPage.marginPoint('album', position).then(({ x, y }) => {
    polaroidsPage.polaroid('album', position).click(x, y);
  });
}

export function focusPhoto(position: number): void {
  albumPage.thumbnail(position).focus();
}

// A Ctrl+click, watched, so that albumPage can say what became of it.
export function ctrlClickPhoto(position: number): void {
  watchNextClick();
  albumPage.thumbnail(position).click({ ctrlKey: true });
}
