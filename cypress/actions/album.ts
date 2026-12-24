// What a visitor does on an album page.
import * as albumPage from '../pages/album';
import { watchNextClick } from '../support/click-default';
import * as siteActions from './site';

// The hash, where there is one, is a photo's id: the address of that photo on its own.
export function visit(slug: string, hash?: string): void {
  siteActions.visit(`/photos/${slug}${hash === undefined ? '' : `#${hash}`}`);
}

export function openPhoto(position: number): void {
  albumPage.thumbnail(position).click();
}

export function focusPhoto(position: number): void {
  albumPage.thumbnail(position).focus();
}

// A Ctrl+click, watched, so that albumPage can say what became of it.
export function ctrlClickPhoto(position: number): void {
  watchNextClick();
  albumPage.thumbnail(position).click({ ctrlKey: true });
}
