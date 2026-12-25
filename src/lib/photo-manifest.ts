import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { photoManifestSchema, type PhotoManifest } from './photos-schema';

export const PHOTO_MANIFEST = 'src/generated/photos.json';

/** The file a run that includes drafts leaves beside its manifest: `<manifestPath>.dev`. */
export const devMarkerFor = (manifestPath: string): string => `${manifestPath}.dev`;

/**
 * Read at build time, from disk, and never imported: the file is a build output, so an import
 * would break `astro check` and the component tests, which run before the pipeline does.
 *
 * A build (`dev` false) refuses a manifest with a dev run's marker beside it. `dev` is passed in
 * because the pipeline loads this module too, where Vite's `import.meta.env` does not exist.
 */
export async function loadPhotoManifest(options: {
  dev: boolean;
  manifestPath?: string;
}): Promise<PhotoManifest> {
  const manifestPath = options.manifestPath ?? PHOTO_MANIFEST;
  const file = path.resolve(process.cwd(), manifestPath);
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(
        `${manifestPath} is missing. Run npm run photos, or npm run dev or npm run build, which run it first.`,
        { cause: error },
      );
    }
    throw error;
  }
  if (!options.dev && existsSync(devMarkerFor(file))) {
    throw new Error(
      `${manifestPath} was written by npm run dev, which includes draft albums, so this build will not publish it. Run npm run build, which processes the photos again first.`,
    );
  }
  return photoManifestSchema.parse(JSON.parse(text));
}
