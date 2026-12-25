import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { makeFixtureImage } from '../../scripts/fixtures/fixture-image';
import { runPhotoPipeline } from '../../scripts/photos/pipeline';
import { makeTempDir, writeAlbum } from '../support/photo-albums';

// The real module, with its readFile counted. This test has a file of its own so that no other
// test runs against a stand-in.
vi.mock('node:fs/promises', async (importOriginal) => {
  const real = await importOriginal<typeof import('node:fs/promises')>();
  return { ...real, readFile: vi.fn(real.readFile) };
});

const folders: string[] = [];
afterEach(async () => {
  await Promise.all(
    folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })),
  );
});

/** How often each original has been opened since this was last asked. */
function opened(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const [file] of vi.mocked(readFile).mock.calls) {
    const name = String(file).split(/[\\/]/).at(-1) ?? '';
    if (name.endsWith('.jpg')) counts[name] = (counts[name] ?? 0) + 1;
  }
  vi.mocked(readFile).mockClear();
  return counts;
}

it(
  'a build with a warm cache opens each original once, where a cold one opens it twice',
  { timeout: 60_000 },
  async () => {
    const root = await makeTempDir();
    folders.push(root);
    const image = (label: string) =>
      makeFixtureImage({ width: 120, height: 80, label, exif: false });
    await writeAlbum(join(root, 'src'), 'trip', {
      'album.yaml': 'title: Trip\ndate: 2025-06-14\n',
      'one.jpg': await image('one'),
      'two.jpg': await image('two'),
    });
    const options = {
      sourceDir: join(root, 'src'),
      includeDrafts: false,
      outputDir: join(root, 'out'),
      cacheDir: join(root, 'cache'),
      manifestPath: join(root, 'gen', 'photos.json'),
      placeholderCssPath: join(root, 'gen', 'photo-placeholders.css'),
    };
    opened();
    const cold = await runPhotoPipeline(options);
    expect(opened()).toEqual({ 'one.jpg': 2, 'two.jpg': 2 });
    const warm = await runPhotoPipeline(options);
    expect(opened()).toEqual({ 'one.jpg': 1, 'two.jpg': 1 });
    expect(warm.manifest).toEqual(cold.manifest);
  },
);
