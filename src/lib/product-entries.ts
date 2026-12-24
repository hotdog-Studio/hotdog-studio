import { getCollection, type CollectionEntry } from 'astro:content';
import { sortProducts } from './products';
import { isVisible } from './work';

/** The products this build shows, in page order. Drafts are included only under `astro dev`. */
export async function getVisibleProducts(): Promise<CollectionEntry<'products'>[]> {
  const products = await getCollection('products', ({ data }) =>
    isVisible(data.draft, import.meta.env.DEV),
  );
  return sortProducts(products);
}
