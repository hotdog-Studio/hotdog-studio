import type { ImageMetadata } from 'astro';
import type { CartEntry } from './cartridge';
import type { Source } from './content-schemas';

/**
 * What these helpers read from a product. A `CollectionEntry<'products'>` fits, and the generic
 * helpers hand back the entry type they were given, so a page keeps every other field.
 */
export type ProductLike = { id: string; data: { name: string; order: number } };

/** The path of a product's page. */
export function productHref(id: string): string {
  return `/products/${id}`;
}

/** The products in the order pages list them: by `order`, lowest first, with ties by name. */
export function sortProducts<T extends ProductLike>(products: readonly T[]): T[] {
  return products.toSorted(
    (a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name, 'en-GB'),
  );
}

/** The text that says whether a product's source can be read. A repo is what makes it open. */
export function productSourceLabel(repo: string | undefined): 'Open source' | 'Private source' {
  return repo === undefined ? 'Private source' : 'Open source';
}

/** A product's source in the terms `SourceBlock` takes. */
export function productSource(repo: string | undefined): Source {
  return repo === undefined ? 'private' : 'public';
}

/** The screenshot that stands for the product: the first one. */
export function leadScreenshot<T>(screenshots: readonly T[]): T {
  const [lead] = screenshots;
  if (lead === undefined) throw new Error('A product has at least one screenshot');
  return lead;
}

/** What a product's cartridge is drawn from. A `CollectionEntry<'products'>` fits. */
type ProductCartridge = {
  id: string;
  data: {
    name: string;
    kind: string;
    repo?: string | undefined;
    screenshots: readonly { src: ImageMetadata }[];
  };
};

/**
 * A product as its cartridge shows it: on the home page, on its shelf of the Products list, at the
 * foot of another product's page and in the slot of its own.
 */
export function productEntry({ id, data }: ProductCartridge): CartEntry & { cover: ImageMetadata } {
  return {
    name: data.name,
    href: productHref(id),
    kind: data.kind,
    badge: productSourceLabel(data.repo),
    cover: leadScreenshot(data.screenshots).src,
    coverIsShot: false,
  };
}

/**
 * The quality every screenshot is encoded at. At Astro's default the AVIF is quality 50, which
 * softens small text; at 80 a screenshot's text is as sharp as the source's.
 */
export const SHOT_QUALITY = 80;

/**
 * A screenshot drawn in one cell of `.card-grid`, as a card of a deck or a gallery tile: the widths
 * it is offered at, and how wide the browser is told the cell is.
 */
export const TILE_WIDTHS: number[] = [480, 960];
export const TILE_SIZES = '(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 100vw';
