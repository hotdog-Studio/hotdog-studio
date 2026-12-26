import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { allowance, compare, difference } from '../../scripts/visual/compare';

const WHITE = [255, 255, 255, 255];
const rgba = (pixels: number[][]): Buffer => Buffer.from(pixels.flat());

describe('difference', () => {
  it('counts a pixel only when one of its channels differs by more than the tolerance, and says how large the largest difference is', () => {
    const kept = rgba([WHITE, WHITE, WHITE, WHITE, WHITE]);
    const shot = rgba([
      WHITE,
      [253, 255, 255, 255],
      [255, 252, 255, 255],
      [255, 255, 250, 255],
      [255, 255, 255, 0],
    ]);
    const { different, largest } = difference(kept, shot, 2);
    expect([different, largest]).toEqual([3, 255]);
  });

  it('draws the pixels that differ in red, and the rest as the first picture, faded', () => {
    const { mask } = difference(
      rgba([
        [0, 0, 0, 255],
        [0, 0, 0, 255],
      ]),
      rgba([
        [0, 0, 0, 255],
        [200, 0, 0, 255],
      ]),
      2,
    );
    expect([...mask]).toEqual([192, 192, 192, 255, 255, 0, 0, 255]);
  });
});

describe('allowance', () => {
  it('is one pixel in a hundred thousand: 10 of a picture 1280 by 800, 3 of one 390 by 844, none of a small one', () => {
    expect([allowance(1280 * 800), allowance(390 * 844), allowance(9999)]).toEqual([10, 3, 0]);
  });
});

describe('compare', () => {
  let folder = '';
  // A grey picture, 500 by 500, with a block of `changed` pixels that are `by` levels lighter.
  const picture = async (
    name: string,
    changed = 0,
    by = 0,
    size = { width: 500, height: 500 },
  ): Promise<string> => {
    const data = Buffer.alloc(size.width * size.height * 4, 128);
    for (let pixel = 0; pixel < changed; pixel += 1) data.fill(128 + by, pixel * 4, pixel * 4 + 3);
    const file = join(folder, `${name}.png`);
    await sharp(data, { raw: { ...size, channels: 4 } })
      .png()
      .toFile(file);
    return file;
  };
  const kept = (update = false) => ({
    update,
    baselines: join(folder, 'kept'),
    diffs: join(folder, 'diffs'),
  });
  beforeAll(async () => {
    folder = mkdtempSync(join(tmpdir(), 'visual-compare-'));
    expect(
      (await compare({ name: 'page', actual: await picture('first'), ...kept(true) })).problem,
    ).toBeUndefined();
  });
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it('passes a picture that is its baseline, and one that differs from it by no more than noise', async () => {
    const same = await compare({ name: 'page', actual: await picture('same'), ...kept() });
    // Every pixel 2 levels off, which is inside the tolerance, and 2 of 250,000 far off, which the allowance takes.
    const noisy = await compare({
      name: 'page',
      actual: await picture('noisy', 250_000, 2),
      ...kept(),
    });
    const speck = await compare({ name: 'page', actual: await picture('speck', 2, 90), ...kept() });
    expect([same.problem, noisy.problem, speck.problem]).toEqual([undefined, undefined, undefined]);
    expect([same.different, noisy.different, noisy.largest, speck.different]).toEqual([0, 0, 2, 2]);
    expect(existsSync(join(folder, 'diffs'))).toBe(false);
  });

  it('fails a picture with a letter changed, says how much of it differs, and draws where', async () => {
    const found = await compare({
      name: 'page',
      actual: await picture('letter', 40, 90),
      ...kept(),
    });
    const diff = join(folder, 'diffs', 'page.png');
    expect(found.problem).toBe(
      `differs from its baseline in 40 of 250000 pixels, by up to 90 of 255: see ${diff}`,
    );
    expect(existsSync(diff)).toBe(true);
  });

  it('fails a picture of another size, and says both sizes', async () => {
    const taller = await picture('taller', 0, 0, { width: 500, height: 600 });
    expect((await compare({ name: 'page', actual: taller, ...kept() })).problem).toBe(
      'is 500 by 600, and its baseline is 500 by 500',
    );
  });

  it('fails a picture that has no baseline, and never makes it one', async () => {
    const found = await compare({ name: 'new-page', actual: await picture('new'), ...kept() });
    expect(found.problem).toBe('has no baseline. Make it with `npm run test:visual:update`');
    expect(readdirSync(join(folder, 'kept'))).toEqual(['page.png']);
  });
});
