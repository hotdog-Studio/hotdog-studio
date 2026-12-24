// What a visitor does on a product page.
import * as siteActions from './site';

export function visit(slug: string): void {
  siteActions.visit(`/products/${slug}`);
}
