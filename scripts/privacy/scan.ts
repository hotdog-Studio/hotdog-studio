// Reads every picture of a folder for the blocks that can say where, when and with what a photo was
// taken: EXIF, XMP and IPTC (spec §8.6). A file of a kind on neither list is a failure, so that a
// new kind of picture cannot join the build without being read.
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import sharp from 'sharp';

export const PICTURES = ['.avif', '.gif', '.ico', '.jpeg', '.jpg', '.png', '.svg', '.webp'];
export const NOT_PICTURES = ['.css', '.html', '.js', '.json', '.pdf', '.txt', '.xml'];

const BLOCKS = ['exif', 'xmp', 'iptc'] as const;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export interface PrivacyReport {
  readonly filesScanned: number;
  readonly withMetadata: readonly { readonly file: string; readonly blocks: readonly string[] }[];
  readonly unknown: readonly string[]; // files of a kind on neither list
  readonly unreadable: readonly { readonly file: string; readonly why: string }[];
}

/**
 * The pictures inside an .ico file, which sharp does not read. One that is not a PNG is a bare
 * bitmap, which has no room for a block of metadata.
 */
export function icoPictures(file: Buffer): Buffer[] {
  if (file.length < 6 || file.readUInt16LE(0) !== 0 || file.readUInt16LE(2) !== 1) {
    throw new Error('not an .ico file');
  }
  return Array.from({ length: file.readUInt16LE(4) }, (_, index) => {
    const entry = 6 + index * 16;
    const length = file.readUInt32LE(entry + 8);
    const start = file.readUInt32LE(entry + 12);
    if (start + length > file.length) throw new Error('an .ico file that ends too soon');
    return file.subarray(start, start + length);
  });
}

async function blocksIn(extension: string, bytes: Buffer): Promise<string[]> {
  const pictures =
    extension === '.ico'
      ? icoPictures(bytes).filter((picture) => picture.subarray(0, 8).equals(PNG_SIGNATURE))
      : [bytes];
  const found = await Promise.all(pictures.map((picture) => sharp(picture).metadata()));
  return BLOCKS.filter((block) => found.some((metadata) => metadata[block] !== undefined));
}

export async function scanFolder(folder: string): Promise<PrivacyReport> {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .sort();
  let filesScanned = 0;
  const withMetadata: { file: string; blocks: string[] }[] = [];
  const unknown: string[] = [];
  const unreadable: { file: string; why: string }[] = [];
  for (const name of files) {
    const extension = extname(name).toLowerCase();
    if (NOT_PICTURES.includes(extension)) continue;
    const file = `${folder.replaceAll('\\', '/')}/${name}`;
    if (!PICTURES.includes(extension)) {
      unknown.push(file);
      continue;
    }
    filesScanned += 1;
    try {
      const blocks = await blocksIn(extension, await readFile(file));
      if (blocks.length > 0) withMetadata.push({ file, blocks });
    } catch (error) {
      unreadable.push({ file, why: error instanceof Error ? error.message : String(error) });
    }
  }
  return { filesScanned, withMetadata, unknown, unreadable };
}

export function privacyProblems(report: PrivacyReport): string[] {
  const { filesScanned, withMetadata, unknown, unreadable } = report;
  if (filesScanned === 0) return ['scanned no picture'];
  return [
    ...withMetadata.map(({ file, blocks }) => `${file} carries ${blocks.join(', ')}`),
    ...unreadable.map(({ file, why }) => `${file} could not be read: ${why}`),
    ...unknown.map(
      (file) =>
        `${file} is of a kind the scan does not know: say in scripts/privacy/scan.ts whether it is a picture`,
    ),
  ];
}
