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

  it('shows five photos of an eight-photo album as a row of polaroids, each deep-linked', async () => {
    const photos = Array.from({ length: 8 }, (_, n) => makePhoto({ id: `${n}123456789` }));
    const doc = await renderHtml(LatestPhotos, {
      album: makeAlbum({ photos, coverId: photos[0]?.id ?? '' }),
    });
    expect(doc.querySelectorAll('ul.photo-grid--row > li > .polaroid')).toHaveLength(5);
    const hrefs = [...doc.querySelectorAll('ul a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(photos.slice(0, 5).map(({ id }) => `/photos/test-album#${id}`));
  });

  // On a narrow window the stylesheet leaves the fifth out, so it is not to be fetched unasked.
  it('loads every photo lazily, so that one that is not shown is not fetched', async () => {
    const photos = Array.from({ length: 5 }, (_, n) => makePhoto({ id: `${n}123456789` }));
    const doc = await renderHtml(LatestPhotos, {
      album: makeAlbum({ photos, coverId: photos[0]?.id ?? '' }),
    });
    const loading = [...doc.querySelectorAll('img')].map((img) => img.getAttribute('loading'));
    expect(loading).toEqual(['lazy', 'lazy', 'lazy', 'lazy', 'lazy']);
  });
});
