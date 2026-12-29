import { describe, expect, it } from 'vitest';
import LatestPhotos from '../../../src/components/LatestPhotos.astro';
import { makeAlbum, makePhoto } from '../../support/photo-manifest';
import { renderHtml } from '../../support/render';

describe('LatestPhotos', () => {
  it('titles the section and links to the album', async () => {
    const doc = await renderHtml(LatestPhotos, {
      album: makeAlbum({ slug: 'album-newer', title: 'Newer' }),
    });
    expect(doc.querySelector('h2#latest-photos-heading')?.textContent).toBe('Latest photos');
    expect(doc.querySelector('section')?.getAttribute('aria-labelledby')).toBe(
      'latest-photos-heading',
    );
    const link = doc.querySelector('p a');
    expect(link?.getAttribute('href')).toBe('/photos/album-newer');
    expect(link?.textContent).toBe('Newer');
    expect(doc.querySelector('p')?.textContent).toBe('From Newer, June 2025.');
  });

  it('shows six photos of an eight-photo album as a row of polaroids, each deep-linked', async () => {
    const photos = Array.from({ length: 8 }, (_, n) => makePhoto({ id: `${n}123456789` }));
    const doc = await renderHtml(LatestPhotos, {
      album: makeAlbum({ photos, coverId: photos[0]?.id ?? '' }),
    });
    expect(doc.querySelectorAll('ul.photo-grid--row > li > .polaroid')).toHaveLength(6);
    const hrefs = [...doc.querySelectorAll('ul a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(photos.slice(0, 6).map(({ id }) => `/photos/test-album#${id}`));
  });

  // From a sixth of the page's frame down to half the window, as the row's arrangements go.
  it('asks for each photo at the width the row gives it', async () => {
    const doc = await renderHtml(LatestPhotos, { album: makeAlbum() });
    const sizes = [...doc.querySelectorAll('source')].map((source) => source.getAttribute('sizes'));
    expect(new Set(sizes)).toEqual(
      new Set([
        '(min-width: 95.5rem) 12.5rem, (min-width: 75rem) calc(16.7vw - 3.5rem), (min-width: 62rem) calc(14vw - 1.5rem), (min-width: 40rem) calc(28vw - 1rem), calc(50vw - 2.75rem)',
      ]),
    );
  });

  // On a narrow window the stylesheet leaves the last two out, so they are not to be fetched unasked.
  it('loads every photo lazily, so that one that is not shown is not fetched', async () => {
    const photos = Array.from({ length: 6 }, (_, n) => makePhoto({ id: `${n}123456789` }));
    const doc = await renderHtml(LatestPhotos, {
      album: makeAlbum({ photos, coverId: photos[0]?.id ?? '' }),
    });
    const loading = [...doc.querySelectorAll('img')].map((img) => img.getAttribute('loading'));
    expect(loading).toEqual(['lazy', 'lazy', 'lazy', 'lazy', 'lazy', 'lazy']);
  });
});
