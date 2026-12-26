// The record of where the visual baselines were made, and what is in their folder (spec §8.4).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BASELINES } from './compare';

export { BASELINES };
export const MADE_IN = 'cypress/visual/baselines/made-in.json';

export interface MadeIn {
  readonly image: string; // the base of docker/ci/Dockerfile
  readonly browser: string; // 'chrome 159.0.8154.112'
  readonly pictures: Readonly<Record<string, string>>; // file name to the SHA-256 of its bytes
}

/** The PNG files of a folder, sorted, and none for a folder that is not there. */
export function baselineFiles(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((file) => file.endsWith('.png'))
    .sort();
}

export function describeBaselines(folder: string, image: string, browser: string): MadeIn {
  const pictures = Object.fromEntries(
    baselineFiles(folder).map((file) => [
      file,
      createHash('sha256')
        .update(readFileSync(join(folder, file)))
        .digest('hex'),
    ]),
  );
  return { image, browser, pictures };
}

/** The baselines that none of the pictures named in `compared` is held to. */
export function unusedBaselines(folder: string, compared: readonly string[]): string[] {
  const used = new Set(compared.map((name) => `${name}.png`));
  return baselineFiles(folder).filter((file) => !used.has(file));
}
