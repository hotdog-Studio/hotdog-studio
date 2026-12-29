// What a cartridge is given that is not a fact of its item: a colour of its own, the mark in its top
// band, and how wide its picture is drawn where it is.
import type { ImageMetadata } from 'astro';

/** One of the five colours a cartridge can have. The stylesheet knows what each looks like. */
export type CartHue = 1 | 2 | 3 | 4 | 5;
/**
 * The mark in a cartridge's top band, which says what kind of thing the cartridge is: a product wears a
 * window (a program), a side project and a case study the code mark, an album of photos the camera.
 */
export type CartEmblem = 'window' | 'code' | 'camera';

/**
 * How wide the picture of the cartridge in the slot is drawn, at its widest: SlotBar.astro draws that
 * cartridge `--slot * 0.84` wide, and `--slot` is 12.5rem at the most.
 */
export const SLOT_SIZES = '10.5rem';

/** The same at the foot of an entry's page: CartMore.astro's columns are 15rem at the widest. */
export const MORE_SIZES = '15rem';

/** One entry of a list, as its cartridge shows it. A `SideProjectItem` is one. */
export type CartEntry = {
  name: string;
  href: string;
  kind?: string | undefined;
  badge: string;
  cover?: ImageMetadata | undefined;
  /** The cover is cut from its middle, and not from its top left corner. */
  coverIsShot: boolean;
};

const HUES: readonly CartHue[] = [1, 2, 3, 4, 5];

/** The colour of the item at this place in its own list, counting from 0: five colours, then round again. */
export function cartHue(index: number): CartHue {
  // A negative or fractional index, as a search that finds nothing gives, picks no colour. It is
  // asked for outright: -5 leaves a remainder of -0, which would pick the first.
  const hue = index >= 0 ? HUES[index % HUES.length] : undefined;
  if (hue === undefined) throw new Error(`${index} is not a place in a list`);
  return hue;
}

/**
 * Each item of a list with the colour of its place in it. A list that then leaves one item out still
 * shows every other in its own colour.
 */
export function withHues<T>(items: readonly T[]): { item: T; hue: CartHue }[] {
  return items.map((item, index) => ({ item, hue: cartHue(index) }));
}
