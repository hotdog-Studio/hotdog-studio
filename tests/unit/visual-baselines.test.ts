import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseImage } from '../../scripts/ci/image';
import {
  BASELINES,
  baselineFiles,
  describeBaselines,
  MADE_IN,
  unusedBaselines,
  type MadeIn,
} from '../../scripts/visual/baselines';
import { PAGES, pictureNames } from '../../scripts/visual/pictures';

describe('the pictures the visual gate takes', () => {
  it('are each kind of page, at two sizes, in both schemes', () => {
    const names = pictureNames();
    expect(new Set(names).size).toBe(PAGES.length * 2 * 2);
    expect(names).toEqual(
      expect.arrayContaining([
        'home-1280x800-light',
        'lightbox-390x844-dark',
        'not-found-1280x800-dark',
        'quality-390x844-light',
      ]),
    );
  });
});

describe('the committed baselines', () => {
  const madeIn = JSON.parse(readFileSync(MADE_IN, 'utf8')) as MadeIn;

  it('are the pictures the gate takes, each of them and no other', () => {
    expect(baselineFiles(BASELINES)).toEqual(
      pictureNames()
        .map((name) => `${name}.png`)
        .sort(),
    );
  });

  it('were made in the image that docker/ci/Dockerfile starts from, in Chrome', () => {
    expect(madeIn.image).toBe(baseImage(readFileSync('docker/ci/Dockerfile', 'utf8')).image);
    expect(madeIn.browser).toMatch(/^chrome \d+\./);
  });

  it('are, byte for byte, the files that were made there', () => {
    expect(describeBaselines(BASELINES, madeIn.image, madeIn.browser).pictures).toEqual(
      madeIn.pictures,
    );
  });
});

describe('unusedBaselines', () => {
  it('names the baselines that no test of a run looked at', () => {
    const folder = mkdtempSync(join(tmpdir(), 'visual-baselines-'));
    for (const file of ['home.png', 'gone.png', 'made-in.json'])
      writeFileSync(join(folder, file), '');
    expect(unusedBaselines(folder, ['home'])).toEqual(['gone.png']);
    expect(unusedBaselines(join(folder, 'no-such-folder'), [])).toEqual([]);
    rmSync(folder, { recursive: true, force: true });
  });
});
