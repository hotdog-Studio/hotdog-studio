// What a visitor does on an album page.
import * as siteActions from './site';

// The hash, where there is one, is a photo's id: the address of that photo on its own.
export function visit(slug: string, hash?: string): void {
  siteActions.visit(`/photos/${slug}${hash === undefined ? '' : `#${hash}`}`);
}
