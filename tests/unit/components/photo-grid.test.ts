import { describe, expect, it } from 'vitest';
import PhotoGrid from '../../../src/components/PhotoGrid.astro';
import {
  collageSizes,
  LATEST_SIZES,
  latestItems,
  lightboxItems,
  srcset,
} from '../../../src/lib/photos';
import { makeAlbum, makePhoto } from '../../support/photo-manifest';
import { renderHtml } from '../../support/render';

describe('PhotoGrid', () => {
  it('gives each lightbox link the data the lightbox reads', async () => {
    const album = makeAlbum();
    const doc = await renderHtml(PhotoGrid, {
      items: lightboxItems(album),
      layout: 'collage',
      label: 'Photos',
    });
    const links = [...doc.querySelectorAll('ul[aria-label="Photos"] > li > .polaroid > a')];
    expect(links).toHaveLength(3);
    album.photos.forEach((photo, n) => {
      const link = links[n];
      expect(link?.getAttribute('id')).toBe(photo.id);
      expect(link?.hasAttribute('data-lightbox-item')).toBe(true);
      expect(link?.getAttribute('data-avif')).toBe(srcset(photo.sources.avif));
      expect(link?.getAttribute('data-webp')).toBe(srcset(photo.sources.webp));
      expect(link?.getAttribute('data-width')).toBe(String(photo.width));
      expect(link?.getAttribute('data-height')).toBe(String(photo.height));
      expect(link?.getAttribute('href')).toBe(`/photos/test-album/${photo.id}-960.webp`);
    });
  });

  it('adds data-caption and data-exif only when they have a value', async () => {
    const [first, second] = makeAlbum().photos;
    if (first === undefined || second === undefined) throw new Error('fixture');
    const download = { href: '/a.jpg', name: 'a.jpg', size: '5.1 MB' };
    const said = { caption: 'Hello.', exifLine: 'Sony · ISO 100', download };
    const nothing = { caption: undefined, exifLine: undefined, download };
    const doc = await renderHtml(PhotoGrid, {
      layout: 'collage',
      items: [
        { photo: first, href: '/a', lightbox: said },
        { photo: second, href: '/b', lightbox: nothing },
      ],
    });
    const [a, b] = [...doc.querySelectorAll('a')];
    expect(a?.getAttribute('data-caption')).toBe('Hello.');
    expect(a?.getAttribute('data-exif')).toBe('Sony · ISO 100');
    expect(b?.hasAttribute('data-caption')).toBe(false);
    expect(b?.hasAttribute('data-exif')).toBe(false);
  });

  it('loads the first `eager` photos eagerly and the rest lazily', async () => {
    const doc = await renderHtml(PhotoGrid, {
      items: lightboxItems(makeAlbum()),
      layout: 'collage',
      eager: 1,
    });
    const loading = [...doc.querySelectorAll('img')].map((img) => img.getAttribute('loading'));
    expect(loading).toEqual(['eager', 'lazy', 'lazy']);
  });

  it('lays an album out as a collage of photos at their own proportions', async () => {
    const landscape = makePhoto({ id: '0123456789', width: 3000, height: 2000 });
    const portrait = makePhoto({ id: '1123456789', width: 2000, height: 3000 });
    const doc = await renderHtml(PhotoGrid, {
      items: lightboxItems(makeAlbum({ photos: [landscape, portrait], coverId: landscape.id })),
      layout: 'collage',
    });
    expect(doc.querySelector('ul')?.classList.contains('photo-grid--collage')).toBe(true);
    expect(doc.querySelectorAll('ul > li > .polaroid.polaroid--own')).toHaveLength(2);
    const sizes = [...doc.querySelectorAll('li source:first-child')].map((source) =>
      source.getAttribute('sizes'),
    );
    expect(sizes).toEqual([collageSizes(landscape), collageSizes(portrait)]);
  });

  it('lays the latest photos out as a row of cut ones', async () => {
    const doc = await renderHtml(PhotoGrid, { items: latestItems(makeAlbum()), layout: 'row' });
    expect(doc.querySelector('ul')?.classList.contains('photo-grid--row')).toBe(true);
    expect(doc.querySelectorAll('ul > li > .polaroid.polaroid--crop')).toHaveLength(3);
    for (const source of doc.querySelectorAll('source')) {
      expect(source.getAttribute('sizes')).toBe(LATEST_SIZES);
    }
  });

  it('keeps its list a list, one polaroid to an item', async () => {
    const doc = await renderHtml(PhotoGrid, { items: latestItems(makeAlbum()), layout: 'row' });
    expect(doc.querySelector('ul')?.getAttribute('role')).toBe('list');
    for (const item of doc.querySelectorAll('li')) {
      expect([...item.children].map((child) => child.classList.contains('polaroid'))).toEqual([
        true,
      ]);
    }
  });

  it('has no inline style', async () => {
    const doc = await renderHtml(PhotoGrid, {
      items: lightboxItems(makeAlbum()),
      layout: 'collage',
    });
    expect(doc.querySelectorAll('[style]')).toHaveLength(0);
  });

  it('gives the latest-photos items no id and no data attributes', async () => {
    const album = makeAlbum();
    const doc = await renderHtml(PhotoGrid, { items: latestItems(album), layout: 'row' });
    const link = doc.querySelector('a');
    expect(link?.getAttribute('href')).toBe(`/photos/test-album#${album.photos[0]?.id}`);
    expect(link?.hasAttribute('id')).toBe(false);
    expect(
      link
        ?.getAttributeNames()
        .filter((name) => name.startsWith('data-') && !name.startsWith('data-astro-')),
    ).toEqual([]);
  });

  it('says of each polaroid of a row that it is a card, and of an album’s page nothing', async () => {
    const cards = async (layout: 'row' | 'collage') => {
      const doc = await renderHtml(PhotoGrid, { items: lightboxItems(makeAlbum()), layout });
      return doc.querySelectorAll('li[data-plug-card]').length;
    };
    expect([await cards('row'), await cards('collage')]).toEqual([3, 0]);
  });
});
