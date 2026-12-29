import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import site from '../../src/site.config';
import { renderSocialImage } from './social-image';
import { renderTouchIcon } from './touch-icon';

// Draws the committed home-screen icon and the default picture of a link preview from the committed
// SVG, and copies it for the header, which the build gives a hashed name. Run it after editing the
// SVG, or the name in the site config.
const SOURCE = 'public/favicon.svg';
const HEADER_TARGET = 'src/assets/logo.svg';
const TOUCH_TARGET = 'public/apple-touch-icon.png';
const SOCIAL_TARGET = 'public/og-default.png';

const svg = await readFile(SOURCE);
await mkdir(dirname(HEADER_TARGET), { recursive: true });
await writeFile(HEADER_TARGET, svg);
console.log(`wrote ${HEADER_TARGET}`);
await writeFile(TOUCH_TARGET, await renderTouchIcon(svg));
console.log(`wrote ${TOUCH_TARGET}`);
await writeFile(SOCIAL_TARGET, await renderSocialImage(svg, site.name));
console.log(`wrote ${SOCIAL_TARGET}`);
