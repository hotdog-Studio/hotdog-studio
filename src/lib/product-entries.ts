import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisible } from './drafts';
import { sortProducts } from './products';

/** The products this build shows, in page order. Drafts are included only under `astro dev`. */
export async function getVisibleProducts(): Promise<CollectionEntry<'products'>[]> {
  const products = await getCollection('products', ({ data }) =>
    isVisible(data.draft, import.meta.env.DEV),
  );
  return sortProducts(products);
}
