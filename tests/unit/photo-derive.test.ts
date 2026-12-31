import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeFixtureImage } from '../../scripts/fixtures/fixture-image';
import {
  describeImage,
  FULL_SIZE_KEY,
  photoId,
  PIPELINE_VERSION,
  widthLadder,
  writeDerivatives,
} from '../../scripts/photos/derive';
import { makeTempDir } from '../support/photo-albums';

const newer1 = join('fixtures', 'photos', 'album-newer', 'newer-1.jpg');
const newer2 = join('fixtures', 'photos', 'album-newer', 'newer-2.jpg');

const tempDirs: string[] = [];
async function temp(): Promise<string> {
  const dir = await makeTempDir();
  tempDirs.push(dir);
  return dir;
}
// Read through a buffer: sharp keeps path-based files open on Windows, which blocks cleanup.
const metaOf = async (path: string) => sharp(await readFile(path)).metadata();

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((d) => rm(d, { recursive: true, force: true })));
});

describe('widthLadder', () => {
  it.each([
    [3000, [480, 960, 1600, 2400]],
    [2400, [480, 960, 1600, 2400]],
    [2000, [480, 960, 1600, 2000]],
    [1600, [480, 960, 1600]],
    [1200, [480, 960, 1200]],
    [960, [480, 960]],
    [400, [400]],
  ])('gives the ladder for a %i px original', (width, expected) => {
    expect(widthLadder(width)).toEqual(expected);
  });
});

describe('photoId', () => {
  it('is the first 10 hex characters of the SHA-256', () => {
    expect(photoId(Buffer.from('abc'))).toBe('ba7816bf8f');
  });
  it('is stable for the same bytes and changes with one byte', () => {
    expect(photoId(Buffer.from('abc'))).toBe(photoId(Buffer.from('abc')));
    expect(photoId(Buffer.from('abd'))).not.toBe(photoId(Buffer.from('abc')));
  });
});

describe('describeImage', { timeout: 60_000 }, () => {
  it('reports the oriented size', async () => {
    const info = await describeImage(await readFile(newer2));
    expect([info.width, info.height]).toEqual([600, 900]);
  });
  it('reports the dominant colour as lower-case hex', async () => {
    const bytes = await sharp({
      create: { width: 64, height: 48, channels: 3, background: '#c89818' },
    })
      .png()
      .toBuffer();
    expect((await describeImage(bytes)).dominantColor).toBe('#c89818');
  });
});

describe('writeDerivatives', { timeout: 60_000 }, () => {
  async function run(
    bytes: Buffer,
    width: number,
    options: { cache?: string; download?: boolean } = {},
  ) {
    const out = await temp();
    const cache = options.cache ?? (await temp());
    const id = photoId(bytes);
    const result = await writeDerivatives({
      read: async () => bytes,
      id,
      album: 'demo',
      width,
      download: options.download ?? true,
      outputDir: out,
      cacheDir: cache,
    });
    return { out, cache, result, id, fullSize: `${id}-full-${FULL_SIZE_KEY}.jpg` };
  }

  it('keeps the orientation upright', async () => {
    const { out, result, fullSize } = await run(await readFile(newer2), 600);
    expect(result.sources.avif.map((s) => s.w)).toEqual([480, 600]);
    for (const source of [...result.sources.avif, ...result.sources.webp]) {
      const meta = await metaOf(join(out, source.src.replace('/photos/', '')));
      expect(meta.width).toBe(source.w);
      expect(meta.height ?? 0).toBeGreaterThan(meta.width ?? Infinity);
    }
    // The original lies on its side and says in its metadata how to turn it, which the file to
    // download no longer has: its pixels have to be turned.
    const full = await metaOf(join(out, 'demo', fullSize));
    expect([full.width, full.height, full.orientation]).toEqual([600, 900, undefined]);
  });

  it('writes the whole photo as one JPEG to download, every pixel of it, and says how large the file is', async () => {
    // Wider than the widest derivative, which stops at 2400.
    const bytes = await makeFixtureImage({ width: 3000, height: 2000, label: 'large' });
    const { out, result, fullSize } = await run(bytes, 3000);
    const file = await readFile(join(out, 'demo', fullSize));
    const meta = await sharp(file).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['jpeg', 3000, 2000]);
    expect(result.fullSize).toEqual({ src: `/photos/demo/${fullSize}`, bytes: file.length });
  });

  it('makes no such file of a photo that is not to be downloaded, in the cache either', async () => {
    const bytes = await makeFixtureImage({ width: 400, height: 300, label: 'kept back' });
    const { out, cache, id, result } = await run(bytes, 400, { download: false });
    expect(result).not.toHaveProperty('fullSize');
    for (const folder of [join(out, 'demo'), join(cache, `v${PIPELINE_VERSION}`)]) {
      expect((await readdir(folder)).sort()).toEqual([`${id}-400.avif`, `${id}-400.webp`]);
    }
  });

  it.each([
    ['a photo', undefined, [1200, 800]],
    ['a photo that its metadata turns', 6, [800, 1200]],
  ])(
    "puts the site's mark in the bottom right corner of the file to download, and nothing on the pictures of the pages: %s",
    async (_, orientation, [width = 0, height = 0]) => {
      const grey = { width: 1200, height: 800, channels: 3 as const, background: '#808080' };
      const bytes = await sharp({ create: grey }).withMetadata({ orientation }).jpeg().toBuffer();
      const { out, result, fullSize } = await run(bytes, width);

      // Where a picture is not the plain grey that the photo is, and how dark and light it gets there.
      const marked = async (src: string) => {
        const { data, info } = await sharp(await readFile(join(out, src.replace('/photos/', ''))))
          .greyscale()
          .raw()
          .toBuffer({ resolveWithObject: true });
        const at = [...data.entries()].filter(([, value]) => Math.abs(value - 128) > 24);
        const across = at.map(([index]) => index % info.width);
        const down = at.map(([index]) => Math.floor(index / info.width));
        const least = (of: number[]): number => of.reduce((a, b) => Math.min(a, b), Infinity);
        const most = (of: number[]): number => of.reduce((a, b) => Math.max(a, b), -Infinity);
        const values = at.map(([, value]) => value);
        return {
          size: [info.width, info.height],
          pixels: at.length,
          left: least(across),
          right: info.width - 1 - most(across),
          top: least(down),
          bottom: info.height - 1 - most(down),
          darkest: least(values),
          lightest: most(values),
        };
      };

      const mark = await marked(`demo/${fullSize}`);
      expect(mark.size).toEqual([width, height]);
      // A fifth of the shorter side wide, and clear of both edges.
      expect(mark.left).toBeGreaterThan(width - 0.23 * 800);
      expect(mark.left).toBeLessThan(width - 0.18 * 800);
      expect(mark.top).toBeGreaterThan(height - 0.06 * 800);
      for (const edge of [mark.right, mark.bottom]) {
        expect(edge).toBeGreaterThan(8);
        expect(edge).toBeLessThan(24);
      }
      // Light letters over a dark shadow: one of the two shows on any photo.
      expect(mark.lightest).toBeGreaterThan(200);
      expect(mark.darkest).toBeLessThan(100);

      for (const { src } of [...result.sources.avif, ...result.sources.webp]) {
        expect((await marked(src)).pixels).toBe(0);
      }
    },
  );

  it('marks a photo of any size', async () => {
    const bytes = await makeFixtureImage({ width: 48, height: 3, label: '' });
    const { out, fullSize } = await run(bytes, 48);
    const meta = await metaOf(join(out, 'demo', fullSize));
    expect([meta.width, meta.height]).toEqual([48, 3]);
  });

  it('strips all metadata (§6.3)', async () => {
    // Bait: newer-1 already carries GPS, a serial and an artist; add XMP and an ICC profile.
    const xmp = Buffer.from(
      '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>' +
        '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
        '<rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator>FIXTURE-XMP</dc:creator>' +
        '</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>',
    );
    const bait = await sharp(await readFile(newer1))
      .keepExif()
      .withXmp(xmp.toString())
      .withIccProfile('p3')
      .jpeg()
      .toBuffer();
    // Preconditions: prove the bait can be detected, or the checks below prove nothing.
    const baitMeta = await sharp(bait).metadata();
    expect(baitMeta.exif).toBeDefined();
    expect(baitMeta.xmp).toBeDefined();
    expect(baitMeta.icc).toBeDefined();
    const markers = ['FIXTURE-SERIAL', 'Fixture Artist', 'FIXTURE-XMP'];
    for (const marker of markers) expect(bait.includes(marker)).toBe(true);

    const { out, fullSize } = await run(bait, 1600);
    const files = await readdir(join(out, 'demo'));
    expect(files).toHaveLength(7);
    expect(files).toContain(fullSize);
    for (const file of files) {
      const bytes = await readFile(join(out, 'demo', file));
      const meta = await sharp(bytes).metadata();
      expect(meta.exif, file).toBeUndefined();
      expect(meta.xmp, file).toBeUndefined();
      // sharp cannot write IPTC, so there is no IPTC precondition; this only guards a regression.
      expect(meta.iptc, file).toBeUndefined();
      expect(meta.icc, file).toBeUndefined();
      for (const marker of markers) expect(bytes.includes(marker), `${file} ${marker}`).toBe(false);
    }
  });

  it('never enlarges', async () => {
    const bytes = await makeFixtureImage({ width: 400, height: 300, label: 'small' });
    const { out, id, result, fullSize } = await run(bytes, 400);
    expect((await readdir(join(out, 'demo'))).sort()).toEqual([
      `${id}-400.avif`,
      `${id}-400.webp`,
      fullSize,
    ]);
    expect(result.sources.avif).toEqual([{ w: 400, src: `/photos/demo/${id}-400.avif` }]);
    for (const file of await readdir(join(out, 'demo'))) {
      expect((await metaOf(join(out, 'demo', file))).width).toBe(400);
    }
  });

  it('uses a cache hit instead of encoding', async () => {
    const bytes = await makeFixtureImage({ width: 400, height: 300, label: 'cached' });
    const id = photoId(bytes);
    const cache = await temp();
    await mkdir(join(cache, `v${PIPELINE_VERSION}`), { recursive: true });
    await writeFile(join(cache, `v${PIPELINE_VERSION}`, `${id}-400.webp`), 'CACHED');
    const { out, fullSize } = await run(bytes, 400, { cache });
    expect(await readFile(join(out, 'demo', `${id}-400.webp`), 'utf8')).toBe('CACHED');
    expect((await readdir(join(cache, `v${PIPELINE_VERSION}`))).sort()).toEqual([
      `${id}-400.avif`,
      `${id}-400.webp`,
      fullSize,
    ]);
  });

  it("ignores another version's cache", async () => {
    const bytes = await makeFixtureImage({ width: 400, height: 300, label: 'old' });
    const id = photoId(bytes);
    const cache = await temp();
    await mkdir(join(cache, 'v0'), { recursive: true });
    await writeFile(join(cache, 'v0', `${id}-400.webp`), 'CACHED');
    const { out } = await run(bytes, 400, { cache });
    const meta = await metaOf(join(out, 'demo', `${id}-400.webp`));
    expect(meta.format).toBe('webp');
  });

  it('reads the original once for a photo with nothing cached, and not at all once everything is', async () => {
    const bytes = await makeFixtureImage({ width: 1000, height: 600, label: 'warm' });
    const read = vi.fn(async () => bytes);
    const input = {
      read,
      id: photoId(bytes),
      album: 'demo',
      width: 1000,
      download: true,
      outputDir: await temp(),
      cacheDir: await temp(),
    };
    const cold = await writeDerivatives(input);
    // Three widths in two formats and the whole photo, from one read.
    const { avif, webp } = cold.sources;
    expect([read.mock.calls.length, avif.length + webp.length]).toEqual([1, 6]);
    await rm(input.outputDir, { recursive: true });
    expect(await writeDerivatives(input)).toEqual(cold);
    expect([read.mock.calls.length, (await readdir(join(input.outputDir, 'demo'))).length]).toEqual(
      [1, 7],
    );
    // One derivative gone from the cache: one more read, for that one.
    await rm(join(input.cacheDir, `v${PIPELINE_VERSION}`, `${input.id}-480.webp`));
    await writeDerivatives(input);
    expect(read.mock.calls.length).toBe(2);
  });
});

describe('pipeline source', () => {
  it('never asks sharp to keep metadata (§6.3)', async () => {
    const dir = join('scripts', 'photos');
    const files = (await readdir(dir, { recursive: true })).filter((f) => /\.(m?ts|m?js)$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    const forbidden =
      /\.(keep(Metadata|Exif|IccProfile|Xmp)|with(Metadata|Exif\w*|IccProfile|Xmp))\s*\(/;
    const offenders: string[] = [];
    for (const file of files) {
      const lines = (await readFile(join(dir, file), 'utf8')).split(/\r?\n/);
      lines.forEach((line, i) => {
        if (forbidden.test(line)) offenders.push(`${file}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });
});
