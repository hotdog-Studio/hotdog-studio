import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { metadataChunks } from '../support/png-chunks';

// The screenshot folders of the products and of the side projects, the fixtures' and the real ones.
const ROOTS = [
  'fixtures/content/products',
  'fixtures/content/side-projects',
  'src/content/products',
  'src/content/side-projects',
];
const FIXTURES = path.join('fixtures', 'content');
// Windows Explorer and macOS Finder make these, and `.gitignore` already ignores them.
const OS_FILES = new Set(['Thumbs.db', 'desktop.ini', '.DS_Store']);

// Collected at module level so that it.each can use the lists.
const files = ROOTS.filter((root) => existsSync(root)).flatMap((root) =>
  readdirSync(root, { recursive: true })
    .map((name) => path.join(root, String(name)))
    .filter((file) => statSync(file).isFile() && !OS_FILES.has(path.basename(file))),
);
const screenshots = files.filter((file) => file.toLowerCase().endsWith('.png'));

describe('product screenshots', () => {
  it('finds the five fixture screenshots', () => {
    expect(screenshots.filter((file) => file.startsWith(FIXTURES)).sort()).toEqual([
      path.join(FIXTURES, 'products', 'fixture-app', 'second.png'),
      path.join(FIXTURES, 'products', 'fixture-app', 'tall.png'),
      path.join(FIXTURES, 'products', 'fixture-app', 'wide.png'),
      path.join(FIXTURES, 'products', 'fixture-private', 'tall-only.png'),
      path.join(FIXTURES, 'side-projects', 'fixture-tool', 'tool-shot.png'),
    ]);
  });

  // A JPEG or a WebP would slip past the check below, which reads PNG chunks.
  it('holds only Markdown and PNG files', () => {
    const others = files.filter((file) => !/\.(md|png)$/.test(file));
    expect(others).toEqual([]);
  });

  // The site strips metadata from photos. A screenshot tool can write some too: the software, the
  // user, the time, or the monitor's colour profile. Any chunk that is not the picture fails.
  it.each(screenshots)('%s carries no metadata', (file) => {
    expect(metadataChunks(readFileSync(file))).toEqual([]);
  });

  // The browser tests need one wide picture and one tall one to tell a crop from a stretch.
  it('the fixture screenshots are the shapes the browser tests rely on', async () => {
    const size = async (name: string) => {
      const { width, height } = await sharp(path.join(FIXTURES, name)).metadata();
      return [width, height];
    };
    expect(await size('products/fixture-app/wide.png')).toEqual([1600, 1000]);
    expect(await size('products/fixture-app/second.png')).toEqual([1600, 1000]);
    expect(await size('products/fixture-app/tall.png')).toEqual([780, 1688]);
    expect(await size('products/fixture-private/tall-only.png')).toEqual([780, 1688]);
    expect(await size('side-projects/fixture-tool/tool-shot.png')).toEqual([1600, 1000]);
  });
});
