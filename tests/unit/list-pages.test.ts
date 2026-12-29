import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Album } from '../../src/lib/photos-schema';
import type { SideProjectItem } from '../../src/lib/side-projects';
import Photos from '../../src/pages/photos/index.astro';
import Products from '../../src/pages/products/index.astro';
import SideProjects from '../../src/pages/side-projects/index.astro';
import { makeAlbum, makePhoto } from '../support/photo-manifest';
import { fakeShot } from '../support/product-shots';
import { renderPage, textOf } from '../support/render';

// The three lists' content, made up: it comes from the content collections and the photo pipeline,
// which only a build runs. A test says what each list has in it.
const content = vi.hoisted(() => ({
  products: [] as unknown[],
  items: [] as unknown[],
  albums: [] as unknown[],
}));
vi.mock('../../src/lib/product-entries', () => ({
  getVisibleProducts: () => Promise.resolve(content.products),
}));
vi.mock('../../src/lib/side-project-entries', () => ({
  getSideProjectItems: () => Promise.resolve(content.items as SideProjectItem[]),
}));
vi.mock('../../src/lib/photo-manifest', () => ({
  loadPhotoManifest: () => Promise.resolve({ albums: content.albums as Album[] }),
}));

const product = (n: number, repo?: string) => ({
  id: `boat-${n}`,
  data: {
    name: `Boat ${n}`,
    kind: 'Desktop app',
    tagline: `Boat ${n} in a line.`,
    summary: `Boat ${n} floats.`,
    stack: ['Oak', 'Pitch'],
    repo,
    screenshots: [{ src: fakeShot(`boat-${n}`, 1600, 1000), alt: 'A boat' }],
  },
});

const items: SideProjectItem[] = [
  {
    name: 'Tide study',
    description: 'How the water was measured.',
    href: '/side-projects/tide-study',
    stack: ['R'],
    badge: 'Private source',
    coverIsShot: false,
  },
  {
    name: 'Tide tracker',
    description: 'When the water turns.',
    href: '/side-projects/tide-tracker',
    kind: 'Command-line tool',
    tagline: 'Tides in your terminal.',
    stack: ['Go', 'Make'],
    badge: 'Open source',
    cover: fakeShot('tide', 1600, 1000),
    coverIsShot: true,
  },
];

// 29 albums of 17 months in three years, newest first, as the manifest has them: some months have
// one album and some two or three.
const MONTHS = [
  '2025-11',
  '2025-09',
  '2025-08',
  '2025-06',
  '2025-05',
  '2025-02',
  '2025-01',
  '2024-12',
  '2024-10',
  '2024-09',
  '2024-07',
  '2024-04',
  '2024-03',
  '2024-01',
  '2023-11',
  '2023-08',
  '2023-05',
];
const albums: Album[] = MONTHS.flatMap((month, m) =>
  Array.from({ length: m < 5 ? 3 : m < 7 ? 2 : 1 }, (_, n) => {
    const slug = `walk-${month}-${n}`;
    const photos = Array.from({ length: n + 1 }, (_, p) =>
      makePhoto({ id: `${p}123456789`, alt: `Photo ${p} of ${slug}` }),
    );
    return makeAlbum({
      slug,
      title: `Walk ${month} ${n}`,
      date: `${month}-${20 - n}`,
      photos,
      coverId: photos.at(-1)?.id ?? '',
      ...(n === 0 ? {} : { description: `Where walk ${n} went.` }),
    });
  }),
);

beforeEach(() => {
  content.products = [product(0, 'https://example.com/boat'), product(1), product(2)];
  content.items = items;
  content.albums = albums;
});

// What each shelf of a page holds, from the top down.
const shelves = (doc: Document) =>
  [...doc.querySelectorAll('[data-shelves] > ul > li[data-shelf]')].map((shelf) => {
    const words = (selector: string) => {
      const found = shelf.querySelector(selector);
      return found ? textOf(found) : undefined;
    };
    return {
      id: shelf.id,
      no: words('.shelf-no'),
      name: words('h2 a'),
      to: shelf.querySelector('h2 a')?.getAttribute('href'),
      hue: shelf.querySelector('.cart')?.getAttribute('data-hue'),
      emblem: shelf.querySelector('.cart-emblem')?.getAttribute('data-emblem'),
      kind: words('.cart .kind'),
      badge: words('.cart .source-badge'),
      lead: words('.cart-shelf-lead'),
      summary: words('.cart-shelf-summary'),
      stack: [...shelf.querySelectorAll('.stack-tags > li')].map(textOf),
    };
  });
const lights = (doc: Document) =>
  [...doc.querySelectorAll('nav.shelf-rail a')].map((light) => [
    light.getAttribute('href'),
    textOf(light),
  ]);
const head = (doc: Document) => [...doc.querySelectorAll('[data-shelf-over] > *')].map(textOf);
const description = (doc: Document) =>
  doc.querySelector('meta[name="description"]')?.getAttribute('content');

describe('the Products page', () => {
  it('keeps its title, its line and its description', async () => {
    const doc = await renderPage(Products, { path: '/products' });
    expect(head(doc)).toEqual([
      'Products',
      'Things I built and shipped. Each page has screenshots and says how the product is built and tested.',
    ]);
    expect(description(doc)).toBe(
      'Things I built and shipped. Each page has screenshots and says how the product is built and tested.',
    );
  });

  it('has a shelf for each product, numbered, in its own colour, with what it is', async () => {
    const found = shelves(await renderPage(Products, { path: '/products' }));
    expect(found).toHaveLength(3);
    expect(found[1]).toEqual({
      id: 'row-boat-1',
      no: '02 / 03',
      name: 'Boat 1',
      to: '/products/boat-1',
      hue: '2',
      emblem: 'window',
      kind: 'Desktop app',
      badge: 'Private source',
      lead: 'Boat 1 in a line.',
      summary: 'Boat 1 floats.',
      stack: ['Oak', 'Pitch'],
    });
    expect(found[0]?.badge).toBe('Open source');
  });

  it('has a light for each shelf, named by its product', async () => {
    const doc = await renderPage(Products, { path: '/products' });
    expect(lights(doc)).toEqual([
      ['#row-boat-0', 'Boat 0'],
      ['#row-boat-1', 'Boat 1'],
      ['#row-boat-2', 'Boat 2'],
    ]);
  });

  it('with no product says what it says, with no shelves and no rail', async () => {
    content.products = [];
    const doc = await renderPage(Products, { path: '/products' });
    expect(head(doc)).toHaveLength(2);
    expect(shelves(doc)).toEqual([]);
    expect(lights(doc)).toEqual([]);
    expect(doc.querySelector('main ul')).toBeNull();
  });
});

describe('the Side projects page', () => {
  it('keeps its title, its line and its description', async () => {
    const doc = await renderPage(SideProjects, { path: '/side-projects' });
    expect(head(doc)).toEqual([
      'Side projects',
      'Smaller projects, one piece of coursework, and a long write-up of how I test Reel Raffle in the browser.',
    ]);
    expect(description(doc)).toBe(
      'Smaller projects, one piece of coursework, and a long write-up of how I test Reel Raffle in the browser.',
    );
  });

  it('has a shelf for each entry, with a tagline where there is one', async () => {
    const found = shelves(await renderPage(SideProjects, { path: '/side-projects' }));
    expect(found).toEqual([
      {
        id: 'row-tide-study',
        no: '01 / 02',
        name: 'Tide study',
        to: '/side-projects/tide-study',
        hue: '1',
        emblem: 'code',
        kind: undefined,
        badge: 'Private source',
        lead: undefined,
        summary: 'How the water was measured.',
        stack: ['R'],
      },
      {
        id: 'row-tide-tracker',
        no: '02 / 02',
        name: 'Tide tracker',
        to: '/side-projects/tide-tracker',
        hue: '2',
        emblem: 'code',
        kind: 'Command-line tool',
        badge: 'Open source',
        lead: 'Tides in your terminal.',
        summary: 'When the water turns.',
        stack: ['Go', 'Make'],
      },
    ]);
  });

  it('cuts a lead screenshot on a cartridge from its middle', async () => {
    const doc = await renderPage(SideProjects, { path: '/side-projects' });
    expect(doc.querySelector('#row-tide-tracker img')?.getAttribute('class')).toBe(
      'shot cover-photo',
    );
    expect(doc.querySelector('#row-tide-study img')).toBeNull();
  });

  it('has a light for each shelf, named by its entry', async () => {
    const doc = await renderPage(SideProjects, { path: '/side-projects' });
    expect(lights(doc)).toEqual([
      ['#row-tide-study', 'Tide study'],
      ['#row-tide-tracker', 'Tide tracker'],
    ]);
  });

  it('with no entry says what it says, with no shelves and no rail', async () => {
    content.items = [];
    const doc = await renderPage(SideProjects, { path: '/side-projects' });
    expect(head(doc)).toHaveLength(2);
    expect(shelves(doc)).toEqual([]);
    expect(lights(doc)).toEqual([]);
  });
});

describe('the Photos page', () => {
  it('has a line under its title', async () => {
    const doc = await renderPage(Photos, { path: '/photos' });
    expect(head(doc)).toEqual([
      'Photos',
      'Hikes, trips and days out with a camera. One album for each.',
    ]);
  });

  it('has a shelf for every one of 29 albums, numbered, five colours round', async () => {
    const found = shelves(await renderPage(Photos, { path: '/photos' }));
    expect(found.map(({ name }) => name)).toEqual(albums.map(({ title }) => title));
    expect([found[0]?.no, found[28]?.no]).toEqual(['01 / 29', '29 / 29']);
    expect(found.slice(0, 7).map(({ hue }) => hue)).toEqual(['1', '2', '3', '4', '5', '1', '2']);
  });

  it('gives each album its month, its count and its camera, and its own words or a sentence', async () => {
    const found = shelves(await renderPage(Photos, { path: '/photos' }));
    expect(found.slice(0, 2)).toEqual([
      {
        id: 'row-walk-2025-11-0',
        no: '01 / 29',
        name: 'Walk 2025-11 0',
        to: '/photos/walk-2025-11-0',
        hue: '1',
        emblem: 'camera',
        kind: 'November 2025',
        badge: '1 photo',
        lead: undefined,
        summary: '1 photo from November 2025.',
        stack: [],
      },
      {
        id: 'row-walk-2025-11-1',
        no: '02 / 29',
        name: 'Walk 2025-11 1',
        to: '/photos/walk-2025-11-1',
        hue: '2',
        emblem: 'camera',
        kind: 'November 2025',
        badge: '2 photos',
        lead: undefined,
        summary: 'Where walk 1 went.',
        stack: [],
      },
    ]);
  });

  it('pictures each album with its cover photo, which keeps what it shows', async () => {
    const doc = await renderPage(Photos, { path: '/photos' });
    expect(doc.querySelector('#row-walk-2025-11-1 img')?.getAttribute('alt')).toBe(
      'Photo 1 of walk-2025-11-1',
    );
  });

  it('has a light for each month, not each album, which leads to the first album of it', async () => {
    const found = lights(await renderPage(Photos, { path: '/photos' }));
    expect(found).toHaveLength(17);
    expect(found.slice(0, 2)).toEqual([
      ['#row-walk-2025-11-0', 'November 2025'],
      ['#row-walk-2025-09-0', 'September 2025'],
    ]);
    expect(found.at(-1)).toEqual(['#row-walk-2023-05-0', 'May 2023']);
  });

  it('with no album says so, with no shelves and no rail', async () => {
    content.albums = [];
    const doc = await renderPage(Photos, { path: '/photos' });
    expect(head(doc)).toEqual(['Photos', 'No albums are published yet.']);
    expect(shelves(doc)).toEqual([]);
    expect(lights(doc)).toEqual([]);
  });
});
