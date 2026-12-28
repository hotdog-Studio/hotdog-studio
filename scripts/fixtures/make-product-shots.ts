import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { makeFixtureImage } from './fixture-image';

// Writes the committed PNG screenshots of the fixture products and side projects. Their Markdown
// files are written by hand and committed, so this script never touches them.
const ROOT = path.join('fixtures', 'content');

type Fixture = { file: string; width: number; height: number };

const FIXTURES: Fixture[] = [
  { file: 'products/fixture-app/wide.png', width: 1600, height: 1000 },
  { file: 'products/fixture-app/second.png', width: 1600, height: 1000 },
  { file: 'products/fixture-app/tall.png', width: 780, height: 1688 },
  { file: 'products/fixture-private/tall-only.png', width: 780, height: 1688 },
  { file: 'side-projects/fixture-tool/tool-shot.png', width: 1600, height: 1000 },
];

for (const { file, width, height } of FIXTURES) {
  const target = path.join(ROOT, file);
  await mkdir(path.dirname(target), { recursive: true });
  const label = path.basename(file, '.png');
  await writeFile(target, await makeFixtureImage({ width, height, label, format: 'png' }));
  console.log(`wrote ${target}`);
}
