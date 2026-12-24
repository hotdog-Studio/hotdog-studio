import sharp from 'sharp';

/** The size iOS asks a home-screen icon for. */
export const TOUCH_ICON_SIZE = 180;
/**
 * The site's dark background (`--color-bg` in the dark scheme). iOS paints a see-through corner
 * black, so the ground is filled.
 */
export const TOUCH_ICON_GROUND = '#111111';
// The SVG's view box is 20 units wide. sharp draws an SVG at 72 dots an inch as one pixel a unit.
const UNITS = 20;

/**
 * The icon as a home-screen picture: every unit of the drawing a whole block of pixels, on a flat
 * ground.
 */
export async function renderTouchIcon(svg: Buffer): Promise<Buffer> {
  return sharp(svg, { density: (72 * TOUCH_ICON_SIZE) / UNITS })
    .flatten({ background: TOUCH_ICON_GROUND })
    .png()
    .toBuffer();
}
