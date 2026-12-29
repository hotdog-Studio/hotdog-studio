import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  renderTouchIcon,
  TOUCH_ICON_GROUND,
  TOUCH_ICON_SIZE,
} from '../../scripts/brand/touch-icon';
import { metadataChunks } from '../support/png-chunks';

const svg = readFileSync('public/favicon.svg');
const ico = readFileSync('public/favicon.ico');
const touch = readFileSync('public/apple-touch-icon.png');

// The drawing is 20 units wide: an 18 by 18 grid with one unit of margin all round.
const UNITS = 20;
const pixels = (png: Buffer) => sharp(png).raw().toBuffer({ resolveWithObject: true });

describe('the site icons', () => {
  // The SVG is served under the site's Content Security Policy and drawn as a picture, so it has to
  // need nothing but itself.
  it('the SVG is a 20-unit drawing with no script, no style and no link out', () => {
    const text = svg.toString('utf8');
    expect(text.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 20 20" ')).toBe(
      true,
    );
    for (const banned of ['<script', '<style', 'style=', 'href', '<image', '<foreignObject']) {
      expect(text.includes(banned), banned).toBe(false);
    }
  });

  it('the SVG is labelled with the site, not with the product it was first drawn for', () => {
    expect(svg.toString('utf8')).toContain('role="img" aria-label="hotdog.studio"');
  });

  // The header shows a copy under src/, which the build names with a hash. `npm run icons` writes it.
  it("the header's copy is the SVG, byte for byte", () => {
    expect(readFileSync('src/assets/logo.svg').equals(svg)).toBe(true);
  });

  // An .ico file starts with a zero, a 1 for "icons" and the number of pictures. Each picture then
  // has a 16-byte entry whose first byte is its width, with 0 standing for 256.
  it('the .ico holds the nine sizes Windows asks an icon for', () => {
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2)]).toEqual([0, 1]);
    const sizes = Array.from(
      { length: ico.readUInt16LE(4) },
      (_, index) => ico.readUInt8(6 + index * 16) || 256,
    );
    expect(sizes).toEqual([16, 24, 32, 48, 64, 72, 96, 128, 256]);
  });

  it('the touch icon is 180 pixels square, opaque and carries no metadata', async () => {
    expect(TOUCH_ICON_SIZE).toBe(180);
    const { width, height, hasAlpha } = await sharp(touch).metadata();
    expect([width, height, hasAlpha]).toEqual([180, 180, false]);
    expect(metadataChunks(touch)).toEqual([]);
  });

  // Whoever edits the SVG and forgets `npm run icons` fails here.
  it('the touch icon is the picture the script draws from the SVG today', async () => {
    const drawn = await pixels(await renderTouchIcon(svg));
    const committed = await pixels(touch);
    expect(committed.data.equals(drawn.data)).toBe(true);
  });

  // Nine pixels to a unit, so no square of the drawing is smeared into its neighbour.
  it("the touch icon keeps every square of the drawing whole, in the drawing's own colours", async () => {
    expect(TOUCH_ICON_GROUND).toBe('#111111');
    const { data, info } = await pixels(touch);
    const cell = TOUCH_ICON_SIZE / UNITS;
    const colours = new Set<string>();
    const mixed: string[] = [];
    for (let row = 0; row < UNITS; row += 1) {
      for (let column = 0; column < UNITS; column += 1) {
        const inCell = new Set<string>();
        for (let y = row * cell; y < (row + 1) * cell; y += 1) {
          for (let x = column * cell; x < (column + 1) * cell; x += 1) {
            const at = (y * info.width + x) * info.channels;
            inCell.add(`#${data.subarray(at, at + 3).toString('hex')}`);
          }
        }
        if (inCell.size !== 1) mixed.push(`${column},${row}`);
        for (const colour of inCell) colours.add(colour);
      }
    }
    expect(mixed).toEqual([]);
    const fills = svg.toString('utf8').match(/(?<=fill=")#[0-9a-f]{6}(?=")/g) ?? [];
    expect([...colours].sort()).toEqual([...new Set([TOUCH_ICON_GROUND, ...fills])].sort());
  });
});
