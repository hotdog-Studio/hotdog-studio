import { describe, expect, it } from 'vitest';
import { formatShown } from '../../src/lib/lightbox';

const PAGE = 'http://unit.test/photos/a';

describe('formatShown', () => {
  // As the build writes them, and as the photo pipeline does.
  const avif = '/_astro/wide.a1.avif 640w, /_astro/wide.b2.avif 1280w';

  it('says AVIF for a file the AVIF list offers, and WebP for any other', () => {
    expect(formatShown('http://unit.test/_astro/wide.b2.avif', avif)).toBe('avif');
    expect(formatShown('http://unit.test/_astro/wide.c3.webp', avif)).toBe('webp');
  });

  // Under `astro dev` a picture's address has no file ending.
  it('knows an AVIF by the list it is in, where the address has no ending', () => {
    const offered = '/_image?href=wide&w=640&f=avif&q=80 640w';
    expect(formatShown('http://unit.test/_image?href=wide&w=640&f=avif&q=80', offered)).toBe(
      'avif',
    );
    expect(formatShown('http://unit.test/_image?href=wide&w=640&f=webp&q=80', offered)).toBe(
      'webp',
    );
  });

  it('says WebP where no AVIF is offered', () => {
    expect(formatShown(PAGE, undefined)).toBe('webp');
    expect(formatShown(PAGE, '')).toBe('webp');
  });
});
