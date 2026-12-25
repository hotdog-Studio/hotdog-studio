import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { renderSocialImage, SOCIAL_IMAGE_INK } from '../../scripts/brand/social-image';
import { TOUCH_ICON_GROUND } from '../../scripts/brand/touch-icon';
import { metadataChunks } from '../support/png-chunks';

const svg = readFileSync('public/favicon.svg');
const committed = readFileSync('public/og-default.png');

const WIDTH = 1200;
const HEIGHT = 630;
// The icon's 20 units, 14 pixels each, from this corner.
const UNITS = 20;
const CELL = 14;
const LEFT = 460;
const TOP = 110;
// The icon ends above this row and the name starts below it.
const SPLIT = 400;

const pixels = (png: Buffer) => sharp(png).raw().toBuffer({ resolveWithObject: true });

/** The colour of each pixel of a picture, as `#rrggbb`. */
async function colours(png: Buffer): Promise<(x: number, y: number) => string> {
  const { data, info } = await pixels(png);
  return (x, y) => {
    const at = (y * info.width + x) * info.channels;
    return `#${data.subarray(at, at + 3).toString('hex')}`;
  };
}

describe('the default picture of a link preview', () => {
  it('is 1200 by 630 pixels, opaque and carries no metadata', async () => {
    const { width, height, hasAlpha } = await sharp(committed).metadata();
    expect([width, height, hasAlpha]).toEqual([WIDTH, HEIGHT, false]);
    expect(metadataChunks(committed)).toEqual([]);
  });

  it("has the site's dark ground in all four corners", async () => {
    const at = await colours(committed);
    expect([at(0, 0), at(WIDTH - 1, 0), at(0, HEIGHT - 1), at(WIDTH - 1, HEIGHT - 1)]).toEqual(
      Array(4).fill(TOUCH_ICON_GROUND),
    );
  });

  it("keeps every square of the icon whole, in the drawing's own colours", async () => {
    const at = await colours(committed);
    const seen = new Set<string>();
    const mixed: string[] = [];
    for (let row = 0; row < UNITS; row += 1) {
      for (let column = 0; column < UNITS; column += 1) {
        const inCell = new Set<string>();
        for (let y = TOP + row * CELL; y < TOP + (row + 1) * CELL; y += 1) {
          for (let x = LEFT + column * CELL; x < LEFT + (column + 1) * CELL; x += 1) {
            inCell.add(at(x, y));
          }
        }
        if (inCell.size !== 1) mixed.push(`${column},${row}`);
        for (const colour of inCell) seen.add(colour);
      }
    }
    expect(mixed).toEqual([]);
    const fills = svg.toString('utf8').match(/(?<=fill=")#[0-9a-f]{6}(?=")/g) ?? [];
    expect([...seen].sort()).toEqual([...new Set([TOUCH_ICON_GROUND, ...fills])].sort());
  });

  // Only how much ink there is: the letters depend on the fonts of the machine that drew them.
  it('writes the name under the icon, in the text colour of the dark scheme', async () => {
    expect(SOCIAL_IMAGE_INK).toBe('#ededed');
    const at = await colours(committed);
    let inked = 0;
    for (let y = SPLIT + 1; y < HEIGHT; y += 1) {
      for (let x = 0; x < WIDTH; x += 1) if (at(x, y) === SOCIAL_IMAGE_INK) inked += 1;
    }
    expect(inked).toBeGreaterThan(2000);
  });

  // Whoever edits the SVG and forgets `npm run icons` fails here.
  it('above the name, is the picture the script draws from the SVG today', async () => {
    const drawn = await pixels(await renderSocialImage(svg, 'Thomas Southcott'));
    const kept = await pixels(committed);
    const above = SPLIT * WIDTH * kept.info.channels;
    expect(drawn.info.channels).toBe(kept.info.channels);
    expect(kept.data.subarray(0, above).equals(drawn.data.subarray(0, above))).toBe(true);
  });

  it('draws a name that holds the characters XML reserves', async () => {
    const drawn = await renderSocialImage(svg, 'Fish & <Chips>');
    expect((await sharp(drawn).metadata()).width).toBe(WIDTH);
  });
});
