// Which pictures the visual gate takes (spec §8.4, with the page list of §6.2). Apart from the rest,
// because the spec that takes them runs in the browser and can import nothing of Node's.

export const PAGES = [
  // The home page rests on one shelf at a time, so it is pictured at each of its stops.
  'home',
  'home-built-and-shipped',
  'home-side-projects',
  'home-latest-photos',
  'products',
  'product',
  'side-projects',
  'side-project',
  'side-project-foot',
  'case-study',
  'photos',
  'album',
  'lightbox',
  'about',
  'not-found',
  'quality',
] as const;
export type PageName = (typeof PAGES)[number];

export const SIZES = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
] as const;

export const SCHEMES = ['light', 'dark'] as const;

/** `home-1280x800-light`: the name of a picture, and of its baseline without `.png`. */
export function pictureName(
  page: PageName,
  size: { width: number; height: number },
  scheme: 'light' | 'dark',
): string {
  return `${page}-${size.width}x${size.height}-${scheme}`;
}

export function pictureNames(): string[] {
  return SIZES.flatMap((size) =>
    PAGES.flatMap((page) => SCHEMES.map((scheme) => pictureName(page, size, scheme))),
  );
}
