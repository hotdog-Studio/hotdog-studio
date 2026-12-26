// How the visual gate (spec §8.4) holds a picture to the one that was kept: pixel by pixel, on sharp.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

export const BASELINES = 'cypress/visual/baselines';
export const DIFFS = 'reports/visual/diff';
/** A channel may differ by this much, of 255, and its pixel still counts as the same. */
export const CHANNEL_TOLERANCE = 2;
/** The share of a picture's pixels that may differ past the tolerance: one in a hundred thousand. */
export const MAX_DIFFERENT_RATIO = 0.00001;

export interface Comparison {
  readonly name: string;
  readonly pixels: number;
  readonly different: number; // pixels that differ from the baseline by more than the tolerance
  readonly largest: number; // the largest difference in any channel of any pixel, of 255
  readonly problem: string | undefined; // why the picture does not pass
}

/** Two pictures of one size, as RGBA bytes. `mask` is red where they differ and the first picture, faded, where they do not. */
export function difference(
  a: Buffer,
  b: Buffer,
  tolerance: number,
): { different: number; largest: number; mask: Buffer } {
  let different = 0;
  let largest = 0;
  const mask = Buffer.alloc(a.length);
  for (let at = 0; at < a.length; at += 4) {
    let here = 0;
    for (let channel = 0; channel < 4; channel += 1) {
      here = Math.max(here, Math.abs(a.readUInt8(at + channel) - b.readUInt8(at + channel)));
    }
    largest = Math.max(largest, here);
    if (here > tolerance) {
      different += 1;
      mask.set([255, 0, 0, 255], at);
      continue;
    }
    for (let channel = 0; channel < 3; channel += 1) {
      mask.writeUInt8(255 - ((255 - a.readUInt8(at + channel)) >> 2), at + channel);
    }
    mask.writeUInt8(255, at + 3);
  }
  return { different, largest, mask };
}

export function allowance(pixels: number): number {
  return Math.floor(pixels * MAX_DIFFERENT_RATIO);
}

function read(file: string) {
  return sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

export async function compare(input: {
  name: string;
  actual: string;
  update: boolean;
  baselines?: string;
  diffs?: string;
}): Promise<Comparison> {
  const { name, actual, update, baselines = BASELINES, diffs = DIFFS } = input;
  const shot = await read(actual);
  const { width, height } = shot.info;
  const pixels = width * height;
  const kept = join(baselines, `${name}.png`);
  // With nothing to hold it to, every pixel of the picture counts as different.
  const failed = (problem: string): Comparison => {
    return { name, pixels, different: pixels, largest: 255, problem };
  };

  if (update) {
    mkdirSync(baselines, { recursive: true });
    copyFileSync(actual, kept);
    return { name, pixels, different: 0, largest: 0, problem: undefined };
  }
  if (!existsSync(kept)) {
    return failed('has no baseline. Make it with `npm run test:visual:update`');
  }
  const baseline = await read(kept);
  if (baseline.info.width !== width || baseline.info.height !== height) {
    return failed(
      `is ${width} by ${height}, and its baseline is ${baseline.info.width} by ${baseline.info.height}`,
    );
  }
  const { different, largest, mask } = difference(baseline.data, shot.data, CHANNEL_TOLERANCE);
  const found = { name, pixels, different, largest };
  if (different <= allowance(pixels)) return { ...found, problem: undefined };
  const diff = join(diffs, `${name}.png`);
  mkdirSync(diffs, { recursive: true });
  await sharp(mask, { raw: { width, height, channels: 4 } })
    .png()
    .toFile(diff);
  return {
    ...found,
    problem: `differs from its baseline in ${different} of ${pixels} pixels, by up to ${largest} of 255: see ${diff}`,
  };
}
