import { describe, expect, it } from 'vitest';
import LatestPhotos from '../../../src/components/LatestPhotos.astro';
import { makeAlbum, makePhoto } from '../../support/photo-manifest';
import { renderHtml } from '../../support/render';

describe('LatestPhotos', () => {
  const shelf = { no: 3, of: 4 };

  it('is a shelf, titled in its line, with what it is given at the far end', async () => {
    const doc = await renderHtml(
      LatestPhotos,
      { ...shelf, album: makeAlbum() },
      { end: '<a href="/photos">All photos</a>' },
    );
    const section = doc.querySelector('section.shelf[data-shelf]');
    expect(section?.id).toBe('latest-photos');
    expect(section?.getAttribute('aria-labelledby')).toBe('latest-photos-heading');
    const line = section?.querySelector(':scope > .shelf-line');
    expect(line?.querySelector('.shelf-no')?.textContent).toBe('03 / 04');
    expect(line?.querySelector('h2#latest-photos-heading')?.textContent).toBe('Latest photos');
    expect(line?.lastElementChild?.getAttribute('href')).toBe('/photos');
  });

  it('says nothing about the album under its heading: the stage holds the photos alone', async () => {
    const doc = await renderHtml(LatestPhotos, { ...shelf, album: makeAlbum({ title: 'Newer' }) });
    expect(doc.querySelectorAll('p')).toHaveLength(0);
    const stage = doc.querySelector('section > .shelf-stage');
    expect(stage?.firstElementChild?.matches('ul.photo-grid--row')).toBe(true);
  });

  it('shows six photos of an eight-photo album as a row of polaroids, each deep-linked', async () => {
    const photos = Array.from({ length: 8 }, (_, n) => makePhoto({ id: `${n}123456789` }));
    const doc = await renderHtml(LatestPhotos, {
      ...shelf,
      album: makeAlbum({ photos, coverId: photos[0]?.id ?? '' }),
    });
    expect(doc.querySelectorAll('ul.photo-grid--row > li > .polaroid')).toHaveLength(6);
    const hrefs = [...doc.querySelectorAll('ul a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(photos.slice(0, 6).map(({ id }) => `/photos/test-album#${id}`));
  });

  // From a sixth of the page's frame down to half the window, as the row's arrangements go.
  it('asks for each photo at the width the row gives it', async () => {
    const doc = await renderHtml(LatestPhotos, { ...shelf, album: makeAlbum() });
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
      ...shelf,
      album: makeAlbum({ photos, coverId: photos[0]?.id ?? '' }),
    });
    const loading = [...doc.querySelectorAll('img')].map((img) => img.getAttribute('loading'));
    expect(loading).toEqual(['lazy', 'lazy', 'lazy', 'lazy', 'lazy', 'lazy']);
  });
});
