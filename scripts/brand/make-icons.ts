import { readFile, writeFile } from 'node:fs/promises';
import { renderTouchIcon } from './touch-icon';

// Draws the committed home-screen icon from the committed SVG. Run it after editing the SVG.
const SOURCE = 'public/favicon.svg';
const TARGET = 'public/apple-touch-icon.png';

await writeFile(TARGET, await renderTouchIcon(await readFile(SOURCE)));
console.log(`wrote ${TARGET}`);
