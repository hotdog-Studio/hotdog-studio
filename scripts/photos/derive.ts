/**
 * Photo ids, the width ladder, the metadata-free AVIF and WebP derivatives (spec §6.3), and the
 * whole photo as a metadata-free JPEG to download.
 *
 * Privacy contract: sharp drops EXIF, XMP, IPTC and ICC data from its output unless asked to
 * keep it, so the encoders below are deliberately never given any metadata option. A unit test
 * scans this folder's source to make sure that stays true.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { copyFile, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp, { type Metadata } from 'sharp';
import type { Photo, PhotoSource } from '../../src/lib/photos-schema';

/** Bump to invalidate every cached derivative when the encoder settings change. */
export const PIPELINE_VERSION = 1;
export const WIDTH_LADDER = [480, 960, 1600, 2400] as const;
const MAX_WIDTH = 2400;

/** The site's mark on the file to download. The drawing includes its distance from the edges. */
const MARK = readFileSync(new URL('./watermark.svg', import.meta.url));
/** How that file is made. The mark's width is a share of the photo's shorter side. */
const FULL_SIZE = { quality: 90, markWidth: 0.22, markAt: 'southeast' } as const;
/**
 * Stands in the file's name for the mark and `FULL_SIZE`. The cache goes by names, and a browser
 * keeps what it got from an address for a year: with another mark it is another file. Anything else
 * that changes the file belongs in `FULL_SIZE` as well.
 */
export const FULL_SIZE_KEY = createHash('sha256')
  .update(MARK)
  .update(JSON.stringify(FULL_SIZE))
  .digest('hex')
  .slice(0, 8);

/** Ladder widths below the original, plus the original's own width capped at the top rung. */
export function widthLadder(originalWidth: number): number[] {
  const top = Math.min(originalWidth, MAX_WIDTH);
  const widths = new Set<number>(WIDTH_LADDER.filter((w) => w < top));
  widths.add(top);
  return [...widths].sort((a, b) => a - b);
}

/** A content hash, so a re-export of the same pixels keeps its id and URL. */
export function photoId(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex').slice(0, 10);
}

/** The size after the EXIF rotation, which is what a browser displays. */
function displayedSize({ autoOrient }: Metadata): { width: number; height: number } {
  if (!autoOrient) throw new Error('Could not read the image size.');
  return autoOrient;
}

export async function describeImage(
  bytes: Buffer,
): Promise<{ width: number; height: number; dominantColor: string }> {
  const image = sharp(bytes);
  const [metadata, stats] = await Promise.all([image.metadata(), image.stats()]);
  const size = displayedSize(metadata);
  const { r, g, b } = stats.dominant;
  const hex = (n: number): string => n.toString(16).padStart(2, '0');
  return { width: size.width, height: size.height, dominantColor: `#${hex(r)}${hex(g)}${hex(b)}` };
}

type Format = 'avif' | 'webp';

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

function encode(bytes: Buffer, width: number, format: Format): Promise<Buffer> {
  const resized = sharp(bytes).rotate().toColorspace('srgb').resize({ width });
  return format === 'avif'
    ? resized.avif({ quality: 55, effort: 4 }).toBuffer()
    : resized.webp({ quality: 80 }).toBuffer();
}

/** The file to download: every pixel of the photo, with the site's mark in its bottom right corner. */
async function encodeFullSize(bytes: Buffer): Promise<Buffer> {
  const { width, height } = displayedSize(await sharp(bytes).metadata());
  const mark = await sharp(MARK)
    .resize({ width: Math.ceil(Math.min(width, height) * FULL_SIZE.markWidth) })
    .toBuffer();
  return sharp(bytes)
    .rotate()
    .toColorspace('srgb')
    .composite([{ input: mark, gravity: FULL_SIZE.markAt }])
    .jpeg({ quality: FULL_SIZE.quality })
    .toBuffer();
}

/**
 * Puts every derivative of one photo in `outputDir`, from the cache where it can: the pictures of the
 * pages and, with `download`, the whole photo as a file. `read` gives the original's bytes: it is
 * called once at most, and not at all when every derivative is cached.
 */
export async function writeDerivatives(input: {
  read: () => Promise<Buffer>;
  id: string;
  album: string;
  width: number;
  download: boolean;
  outputDir: string;
  cacheDir: string;
}): Promise<Pick<Photo, 'sources' | 'fullSize'>> {
  const { read, id, album, width, download, outputDir, cacheDir } = input;
  let bytes: Buffer | undefined;
  const cache = join(cacheDir, `v${PIPELINE_VERSION}`);
  const albumDir = join(outputDir, album);
  await mkdir(cache, { recursive: true });
  await mkdir(albumDir, { recursive: true });

  const put = async (name: string, make: (bytes: Buffer) => Promise<Buffer>): Promise<string> => {
    const cached = join(cache, name);
    // AVIF encoding is slow, so an unchanged photo is only ever copied from the cache.
    if (!(await exists(cached))) {
      bytes ??= await read();
      // Write then rename, so an interrupted build never leaves a truncated file that
      // would count as a cache hit for ever.
      const temporary = `${cached}.${process.pid}.tmp`;
      await writeFile(temporary, await make(bytes));
      await rename(temporary, cached);
    }
    await copyFile(cached, join(albumDir, name));
    return `/photos/${album}/${name}`;
  };

  const sources: { avif: PhotoSource[]; webp: PhotoSource[] } = { avif: [], webp: [] };
  for (const w of widthLadder(width)) {
    for (const format of ['avif', 'webp'] as const) {
      const src = await put(`${id}-${w}.${format}`, (original) => encode(original, w, format));
      sources[format].push({ w, src });
    }
  }
  if (!download) return { sources };
  const fullSize = `${id}-full-${FULL_SIZE_KEY}.jpg`;
  const src = await put(fullSize, encodeFullSize);
  return { sources, fullSize: { src, bytes: (await stat(join(albumDir, fullSize))).size } };
}
