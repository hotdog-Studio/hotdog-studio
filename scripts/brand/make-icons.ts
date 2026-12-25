import { readFile, writeFile } from 'node:fs/promises';
import site from '../../src/site.config';
import { renderSocialImage } from './social-image';
import { renderTouchIcon } from './touch-icon';

// Draws the committed home-screen icon and the default picture of a link preview from the committed
// SVG. Run it after editing the SVG, or the name in the site config.
const SOURCE = 'public/favicon.svg';
const TOUCH_TARGET = 'public/apple-touch-icon.png';
const SOCIAL_TARGET = 'public/og-default.png';

const svg = await readFile(SOURCE);
await writeFile(TOUCH_TARGET, await renderTouchIcon(svg));
console.log(`wrote ${TOUCH_TARGET}`);
await writeFile(SOCIAL_TARGET, await renderSocialImage(svg, site.name));
console.log(`wrote ${SOCIAL_TARGET}`);
