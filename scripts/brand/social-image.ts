import sharp from 'sharp';
import { TOUCH_ICON_GROUND } from './touch-icon';

/** The text colour of the site's dark scheme (`--color-text`). */
export const SOCIAL_IMAGE_INK = '#ededed';
// The size link previews ask for. sharp draws an SVG as one pixel a unit.
const WIDTH = 1200;
const HEIGHT = 630;
// The icon, centred, at 14 pixels to each of the 20 units of its view box.
const ICON = { x: 460, y: 110, size: 280 };

const escapeText = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** What is between the outer `<svg …>` and `</svg>` of the icon. */
function drawingOf(svg: Buffer): string {
  const drawing = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg.toString('utf8'))?.[1];
  if (drawing === undefined) throw new Error('the icon is not an SVG');
  return drawing;
}

/**
 * The picture a link to the site previews with: the icon above the name, on the flat ground of the
 * home-screen icon.
 */
export async function renderSocialImage(svg: Buffer, name: string): Promise<Buffer> {
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="${TOUCH_ICON_GROUND}"/>
    <svg x="${ICON.x}" y="${ICON.y}" width="${ICON.size}" height="${ICON.size}" viewBox="-1 -1 20 20" shape-rendering="crispEdges">${drawingOf(svg)}</svg>
    <text x="600" y="500" text-anchor="middle" font-family="Segoe UI, Helvetica Neue, Arial, DejaVu Sans, sans-serif" font-size="84" font-weight="700" fill="${SOCIAL_IMAGE_INK}">${escapeText(name)}</text>
  </svg>`;
  return sharp(Buffer.from(picture)).flatten({ background: TOUCH_ICON_GROUND }).png().toBuffer();
}
