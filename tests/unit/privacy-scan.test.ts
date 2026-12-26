import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import { icoPictures, privacyProblems, scanFolder } from '../../scripts/privacy/scan';

describe('the privacy scan', () => {
  const folder = mkdtempSync(join(tmpdir(), 'privacy-'));
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it('control: finds the EXIF that every fixture original carries on purpose', async () => {
    const report = await scanFolder('fixtures/photos');
    expect(report.filesScanned).toBeGreaterThan(0);
    expect(report.withMetadata.map(({ blocks }) => blocks)).toEqual(
      Array.from({ length: report.filesScanned }, () => ['exif']),
    );
    expect(privacyProblems(report)[0]).toMatch(/^fixtures\/photos\/.+ carries exif$/);
  });

  it('passes a picture with nothing in it, and counts it', async () => {
    writeFileSync(
      join(folder, 'clean.png'),
      await sharp({ create: { width: 2, height: 2, channels: 3, background: '#fff' } })
        .png()
        .toBuffer(),
    );
    writeFileSync(join(folder, 'page.html'), '<p>Not a picture</p>');
    const report = await scanFolder(folder);
    expect([report.filesScanned, privacyProblems(report)]).toEqual([1, []]);
  });

  it('reads an .ico picture by picture, where sharp cannot read the file at all', async () => {
    const icon = readFileSync('public/favicon.ico');
    const pictures = icoPictures(icon);
    // The largest is a PNG, which could carry a block. The others are bare bitmaps, which cannot.
    expect(pictures.filter((picture) => picture.subarray(1, 4).toString() === 'PNG')).toHaveLength(
      1,
    );
    expect(pictures.length).toBeGreaterThan(1);
    await expect(sharp(icon).metadata()).rejects.toThrow('unsupported image format');
    writeFileSync(join(folder, 'favicon.ico'), icon);
    expect(privacyProblems(await scanFolder(folder))).toEqual([]);
  });

  it('fails for a file of a kind it does not know, for a picture it cannot read, and for a folder with no picture', async () => {
    writeFileSync(join(folder, 'new-kind.jxl'), '');
    writeFileSync(join(folder, 'broken.webp'), 'not a picture');
    const problems = privacyProblems(await scanFolder(folder));
    expect(problems).toEqual([
      expect.stringMatching(/broken\.webp could not be read: /),
      expect.stringMatching(/new-kind\.jxl is of a kind the scan does not know/),
    ]);
    expect(
      privacyProblems({ filesScanned: 0, withMetadata: [], unknown: [], unreadable: [] }),
    ).toEqual(['scanned no picture']);
  });
});
