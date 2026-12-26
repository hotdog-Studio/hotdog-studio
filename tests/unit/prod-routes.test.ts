import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { builtRoutes, pageFiles, routesOf } from '../../scripts/prod/routes';

const made: string[] = [];

function build(files: readonly string[]): string {
  const folder = mkdtempSync(join(tmpdir(), 'routes-'));
  made.push(folder);
  for (const file of files) {
    mkdirSync(join(folder, file, '..'), { recursive: true });
    writeFileSync(join(folder, file), '');
  }
  return folder;
}

afterAll(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

describe('routesOf', () => {
  it('names each page as a visitor asks for it, in order', () => {
    const files = ['photos/album-newer/index.html', 'index.html', 'about/index.html', '404.html'];
    expect(routesOf(files)).toEqual(['/', '/404', '/about', '/photos/album-newer']);
  });

  it('takes the paths of Windows, and leaves out what is not a page', () => {
    const files = ['products\\aim\\index.html', 'quality\\summary.json', '_astro/site.css'];
    expect(routesOf(files)).toEqual(['/products/aim']);
  });
});

describe('pageFiles', () => {
  it('finds the pages of a build at any depth, with forward slashes, in order', () => {
    const folder = build(['photos/album/index.html', 'index.html', 'photos/album/one.avif']);
    expect(pageFiles(folder)).toEqual(['index.html', 'photos/album/index.html']);
    expect(builtRoutes(folder)).toEqual(['/', '/photos/album']);
  });

  it.each([
    ['a build with no page', build(['favicon.svg'])],
    ['a folder that is not there', join(tmpdir(), 'routes-of-no-build')],
  ])('refuses %s', (_, folder) => {
    expect(() => pageFiles(folder)).toThrow(/holds no page\. Run `npm run build` first/);
    expect(() => builtRoutes(folder)).toThrow(/holds no page/);
  });
});
