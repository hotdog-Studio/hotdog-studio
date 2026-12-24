import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { makeFixtureImage } from './fixture-image';

// Writes the committed PNG screenshots of the fixture products. The products' Markdown files are
// written by hand and committed, so this script never touches them.
const ROOT = path.join('fixtures', 'content', 'products');

type Fixture = { file: string; width: number; height: number };

const FIXTURES: Fixture[] = [
  { file: 'fixture-app/wide.png', width: 1600, height: 1000 },
  { file: 'fixture-app/second.png', width: 1600, height: 1000 },
  { file: 'fixture-app/tall.png', width: 780, height: 1688 },
  { file: 'fixture-private/tall-only.png', width: 780, height: 1688 },
];

for (const { file, width, height } of FIXTURES) {
  const target = path.join(ROOT, file);
  await mkdir(path.dirname(target), { recursive: true });
  const label = path.basename(file, '.png');
  await writeFile(target, await makeFixtureImage({ width, height, label, format: 'png' }));
  console.log(`wrote ${target}`);
}
