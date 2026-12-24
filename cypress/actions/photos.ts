// What a visitor does on the photos index.
import * as photosPage from '../pages/photos';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/photos');
}

export function openAlbum(title: string): void {
  photosPage.albumLink(title).click();
}
