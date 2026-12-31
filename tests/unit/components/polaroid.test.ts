import { describe, expect, it } from 'vitest';
import Polaroid from '../../../src/components/Polaroid.astro';
import { largestWebp, srcset, type PhotoGridItem } from '../../../src/lib/photos';
import { makePhoto } from '../../support/photo-manifest';
import { renderHtml } from '../../support/render';

const photo = makePhoto({ caption: 'A caption that only the viewer shows.' });
const camera = {
  camera: 'FixtureCam X1',
  lens: 'Fixture 35mm F1.8',
  settings: '35 mm · f/1.8 · 1/250 s · ISO 100',
};
const plain: PhotoGridItem = { photo, href: '/photos/test-album#0123456789', cameraData: camera };
const full = '/photos/test-album/0123456789-full-0a1b2c3d.jpg';
const inViewer: PhotoGridItem = {
  photo,
  href: largestWebp(photo),
  lightbox: {
    caption: photo.caption,
    exifLine: 'FixtureCam X1 · ISO 100',
    download: { href: full, name: 'test-album-01.jpg', size: '5.1 MB' },
  },
  cameraData: camera,
};

const render = (item: PhotoGridItem = plain, overrides: Record<string, unknown> = {}) =>
  renderHtml(Polaroid, { item, sizes: '100vw', loading: 'lazy', shape: 'crop', ...overrides });

/** The margin's spans, each with its class and its text. */
const margin = (doc: Document) =>
  [...doc.querySelectorAll('.polaroid > .polaroid-data > span')].map((span) => [
    span.getAttribute('class'),
    span.textContent,
  ]);

/** A link's data attributes, leaving out what Astro adds to scope the styles. */
const dataAttributes = (link: Element | null) =>
  link
    ?.getAttributeNames()
    .filter((name) => name.startsWith('data-') && !name.startsWith('data-astro-'))
    .sort();

describe('Polaroid', () => {
  it('holds the picture alone in its link, with the margin after it', async () => {
    const doc = await render();
    const parts = [...doc.querySelectorAll('.polaroid > *')].map((part) => part.tagName);
    expect(parts).toEqual(['A', 'DIV']);
    const link = doc.querySelector('.polaroid > a');
    expect(link?.getAttribute('href')).toBe('/photos/test-album#0123456789');
    expect([...(link?.children ?? [])].map((child) => child.tagName)).toEqual(['PICTURE']);
    // So the link's name is the photo's alternative text and nothing else.
    expect(link?.textContent.trim()).toBe('');
    expect(link?.querySelector('img')?.getAttribute('alt')).toBe(photo.alt);
  });

  it('gives the link what the viewer reads, when the photo opens in it', async () => {
    const link = (await render(inViewer)).querySelector('a');
    expect(link?.getAttribute('href')).toBe(largestWebp(photo));
    expect(link?.getAttribute('id')).toBe(photo.id);
    expect(dataAttributes(link)).toEqual([
      'data-avif',
      'data-caption',
      'data-download',
      'data-download-name',
      'data-download-size',
      'data-exif',
      'data-height',
      'data-lightbox-item',
      'data-webp',
      'data-width',
    ]);
    expect(link?.getAttribute('data-avif')).toBe(srcset(photo.sources.avif));
    expect(link?.getAttribute('data-webp')).toBe(srcset(photo.sources.webp));
    expect(link?.getAttribute('data-width')).toBe(String(photo.width));
    expect(link?.getAttribute('data-height')).toBe(String(photo.height));
    expect(link?.getAttribute('data-caption')).toBe(photo.caption);
    expect(link?.getAttribute('data-exif')).toBe('FixtureCam X1 · ISO 100');
    expect(link?.getAttribute('data-download')).toBe(full);
    expect(link?.getAttribute('data-download-name')).toBe('test-album-01.jpg');
    expect(link?.getAttribute('data-download-size')).toBe('5.1 MB');
  });

  it('says nothing of a file to download where the photo has none', async () => {
    const link = (await render({ ...inViewer, lightbox: {} })).querySelector('a');
    expect(dataAttributes(link)).toEqual([
      'data-avif',
      'data-height',
      'data-lightbox-item',
      'data-webp',
      'data-width',
    ]);
  });

  it('gives a plain link no id and nothing for the viewer', async () => {
    const link = (await render()).querySelector('a');
    expect(link?.hasAttribute('id')).toBe(false);
    expect(dataAttributes(link)).toEqual([]);
  });

  it('writes the camera, the lens and the settings, in that order', async () => {
    expect(margin(await render())).toEqual([
      ['polaroid-camera', camera.camera],
      ['polaroid-lens', camera.lens],
      ['polaroid-settings', camera.settings],
    ]);
  });

  it.each([
    ['polaroid-camera', { camera: 'FixtureCam X1' }, 'FixtureCam X1'],
    ['polaroid-lens', { lens: 'Fixture 35mm F1.8' }, 'Fixture 35mm F1.8'],
    ['polaroid-settings', { settings: 'ISO 100' }, 'ISO 100'],
  ])('writes a %s on its own where there is nothing else', async (name, cameraData, text) => {
    expect(margin(await render({ ...plain, cameraData }))).toEqual([[name, text]]);
  });

  it('keeps an empty margin for a photo with no camera data', async () => {
    const doc = await render({ photo, href: '/a' });
    expect(doc.querySelectorAll('.polaroid > .polaroid-data')).toHaveLength(1);
    expect(doc.querySelector('.polaroid-data')?.innerHTML.trim()).toBe('');
  });

  it('shows no caption, which is read in the viewer', async () => {
    for (const item of [plain, inViewer]) {
      const doc = await render(item);
      expect(doc.querySelector('.polaroid')?.textContent).not.toContain(photo.caption);
    }
  });

  it.each([
    ['crop', 'thumbnail'],
    ['own', 'whole'],
  ])('draws the shape %s', async (shape, look) => {
    const doc = await render(plain, { shape, sizes: '21rem', loading: 'eager' });
    expect(doc.querySelector('.polaroid')?.classList.contains(`polaroid--${shape}`)).toBe(true);
    const img = doc.querySelector('img');
    expect(img?.getAttribute('class')?.split(' ')).toEqual([look, `ph-${photo.id}`]);
    expect(img?.getAttribute('loading')).toBe('eager');
    expect(doc.querySelector('source')?.getAttribute('sizes')).toBe('21rem');
  });

  it('has no inline style', async () => {
    expect((await render(inViewer)).querySelectorAll('[style]')).toHaveLength(0);
  });
});
