import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { devMarkerFor, loadPhotoManifest } from '../../src/lib/photo-manifest';
import { makeTempDir } from '../support/photo-albums';
import { makeAlbum } from '../support/photo-manifest';

const folders: string[] = [];
afterEach(async () => {
  await Promise.all(
    folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })),
  );
});

/** A valid manifest of one album in a folder of its own, with or without a dev run's marker. */
async function manifest(marked: boolean): Promise<string> {
  const folder = await makeTempDir();
  folders.push(folder);
  const manifestPath = join(folder, 'photos.json');
  await writeFile(manifestPath, JSON.stringify({ albums: [makeAlbum()] }));
  if (marked) await writeFile(devMarkerFor(manifestPath), '');
  return manifestPath;
}

const slugs = async (dev: boolean, marked: boolean): Promise<string[]> =>
  (await loadPhotoManifest({ dev, manifestPath: await manifest(marked) })).albums.map(
    (album) => album.slug,
  );

it('the marker sits beside the manifest, under its name', () => {
  expect(devMarkerFor('src/generated/photos.json')).toBe('src/generated/photos.json.dev');
});

it('a build refuses a manifest that a dev run wrote, and says what to run', async () => {
  await expect(slugs(false, true)).rejects.toThrow(
    'was written by npm run dev, which includes draft albums, so this build will not publish it. Run npm run build, which processes the photos again first.',
  );
});

it('the dev server reads a manifest that a dev run wrote, and a build reads one with no marker', async () => {
  expect([await slugs(true, true), await slugs(true, false), await slugs(false, false)]).toEqual([
    ['test-album'],
    ['test-album'],
    ['test-album'],
  ]);
});

it('says what to run when there is no manifest, naming the file it looked for', async () => {
  const folder = await makeTempDir();
  folders.push(folder);
  const manifestPath = join(folder, 'photos.json');
  await expect(loadPhotoManifest({ dev: false, manifestPath })).rejects.toThrow(
    `${manifestPath} is missing. Run npm run photos, or npm run dev or npm run build, which run it first.`,
  );
});
