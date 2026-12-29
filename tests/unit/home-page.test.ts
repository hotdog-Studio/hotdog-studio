import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Album } from '../../src/lib/photos-schema';
import Home from '../../src/pages/index.astro';
import { makeAlbum } from '../support/photo-manifest';
import { renderPage } from '../support/render';

// The home page's content, made up: it comes from the content collections and the photo pipeline,
// which only a build runs. A test says which of the three lists has anything in it.
const content = vi.hoisted(() => ({ products: 0, albums: [] as unknown[] }));
vi.mock('../../src/lib/product-entries', () => ({
  getVisibleProducts: () =>
    Promise.resolve(
      Array.from({ length: content.products }, (_, n) => ({
        id: `boat-${n}`,
        data: {
          name: `Boat ${n}`,
          kind: 'Desktop app',
          summary: 'It floats.',
          repo: 'https://example.com/boat',
          screenshots: [
            { src: { src: '/boat.png', width: 1600, height: 1000, format: 'png' }, alt: 'A boat' },
          ],
        },
      })),
    ),
}));
// One side project with no picture, so that nothing asks for an image.
vi.mock('../../src/lib/side-project-entries', () => ({
  getSideProjectItems: () =>
    Promise.resolve([
      {
        name: 'Tide tracker',
        href: '/side-projects/tide-tracker',
        description: 'When the water turns.',
        badge: 'Private source',
      },
    ]),
}));
vi.mock('../../src/lib/photo-manifest', () => ({
  loadPhotoManifest: () => Promise.resolve({ albums: content.albums as Album[] }),
}));

const home = async ({ products = 2, album = true } = {}) => {
  content.products = products;
  content.albums = album ? [makeAlbum()] : [];
  return renderPage(Home);
};

// What each shelf of a page says of itself, from the top down.
const shelves = (doc: Document) =>
  [...doc.querySelectorAll('[data-shelves] [data-shelf]')].map((shelf) => ({
    id: shelf.id,
    no: shelf.querySelector('.shelf-no')?.textContent,
    heading: shelf.querySelector('h2')?.textContent,
    all: shelf.querySelector('.shelf-all')?.textContent.trim(),
    to: shelf.querySelector('.shelf-all')?.getAttribute('href'),
  }));
const lights = (doc: Document) =>
  [...doc.querySelectorAll('.shelf-rail a')].map((light) => [
    light.getAttribute('href'),
    light.textContent.trim(),
  ]);

describe('the home page', () => {
  beforeEach(() => {
    content.products = 0;
    content.albums = [];
  });

  it('has its three shelves, numbered, each with the way to its whole list', async () => {
    expect(shelves(await home())).toEqual([
      {
        id: 'built-and-shipped',
        no: '01 / 03',
        heading: 'Built and shipped',
        all: 'All products',
        to: '/products',
      },
      {
        id: 'side-projects',
        no: '02 / 03',
        heading: 'Side projects',
        all: 'All side projects',
        to: '/side-projects',
      },
      {
        id: 'latest-photos',
        no: '03 / 03',
        heading: 'Latest photos',
        all: 'All photos',
        to: '/photos',
      },
    ]);
  });

  it.each([
    ['with no album', { album: false }, ['01 / 02 Built and shipped', '02 / 02 Side projects']],
    ['with no product', { products: 0 }, ['01 / 02 Side projects', '02 / 02 Latest photos']],
    ['with neither', { products: 0, album: false }, ['01 / 01 Side projects']],
  ])('counts the shelves it has, %s', async (_which, holding, expected) => {
    const found = shelves(await home(holding)).map(({ no, heading }) => `${no} ${heading}`);
    expect(found).toEqual(expected);
  });

  it("names its shelves in the rail, the last thing in the page's main part", async () => {
    const doc = await home();
    expect(lights(doc)).toEqual([
      ['#built-and-shipped', 'Built and shipped'],
      ['#side-projects', 'Side projects'],
      ['#latest-photos', 'Latest photos'],
    ]);
    expect(doc.querySelector('main')?.lastElementChild?.matches('nav.shelf-rail')).toBe(true);
  });

  it('gives the rail a light for each shelf it has, and no other', async () => {
    expect(lights(await home({ album: false }))).toHaveLength(2);
    expect(lights(await home({ products: 0, album: false }))).toEqual([]);
  });

  it('stands an introduction over the shelves, which is not one of them', async () => {
    const over = (await home()).querySelector('[data-shelf-over]');
    expect(over?.id).toBe('introduction');
    expect(over?.querySelector('h1')).not.toBeNull();
    expect(over?.querySelectorAll('[data-shelf], .shelf-no, .shelf-rule')).toHaveLength(0);
    expect(over?.hasAttribute('data-shelf')).toBe(false);
  });

  it('lays the side projects in a pile', async () => {
    const deck = (await home()).querySelector('#side-projects');
    expect(deck?.classList.contains('deck--pile')).toBe(true);
  });
});
