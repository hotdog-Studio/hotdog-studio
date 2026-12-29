import { describe, expect, it } from 'vitest';
import ProductShots from '../../../src/components/ProductShots.astro';
import { fakeShot, qualitiesIn, queryOf, widthsIn } from '../../support/product-shots';
import { renderHtml, textOf } from '../../support/render';

// A wide lead, then one picture narrower than every width on offer and one taller than it is wide.
const screenshots = [
  {
    src: fakeShot('wide', 2560, 1600),
    alt: 'The dashboard during an import.',
    caption: 'The dashboard, part-way through a card.',
  },
  { src: fakeShot('small', 935, 628), alt: 'The main menu.' },
  {
    src: fakeShot('tall', 780, 1688),
    alt: 'The dashboard on a phone.',
    caption: 'The same page at phone width.',
  },
];
const render = (shots = screenshots) => renderHtml(ProductShots, { screenshots: shots });
const images = (doc: Document) => [...doc.querySelectorAll('section img')];
const links = (doc: Document) => [...doc.querySelectorAll('section a')];
const read = (doc: Document, attribute: string) =>
  links(doc).map((link) => link.getAttribute(attribute));

describe('ProductShots', () => {
  it('is a region named Screenshots', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('section[aria-label="Screenshots"]')).toHaveLength(1);
  });

  it('shows every screenshot once, in the order given, with its alt text', async () => {
    const doc = await render();
    expect(images(doc).map((img) => img.getAttribute('alt'))).toEqual([
      'The dashboard during an import.',
      'The main menu.',
      'The dashboard on a phone.',
    ]);
  });

  it('puts the first in the lead, outside the gallery list, and the rest inside it', async () => {
    const doc = await render();
    expect(doc.querySelector('.lead img')?.getAttribute('alt')).toBe(
      'The dashboard during an import.',
    );
    expect(doc.querySelector('ul .lead')).toBeNull();
    const tiles = [...doc.querySelectorAll('ul.gallery > li img')];
    expect(tiles.map((img) => img.getAttribute('alt'))).toEqual([
      'The main menu.',
      'The dashboard on a phone.',
    ]);
    expect(doc.querySelector('ul.gallery')?.getAttribute('role')).toBe('list');
  });

  it('loads the lead eagerly and the rest lazily', async () => {
    const doc = await render();
    expect(images(doc).map((img) => img.getAttribute('loading'))).toEqual([
      'eager',
      'lazy',
      'lazy',
    ]);
  });

  it('gives every image the size of its source, so the page does not jump as they load', async () => {
    const doc = await render();
    expect(
      images(doc).map((img) => [img.getAttribute('width'), img.getAttribute('height')]),
    ).toEqual([
      ['2560', '1600'],
      ['935', '628'],
      ['780', '1688'],
    ]);
  });

  it('offers each as AVIF then WebP: the lead up to 1920 wide, a tile up to 960, and none wider than its source', async () => {
    const doc = await render();
    const offered = [...doc.querySelectorAll('section picture')].map((picture) =>
      [...picture.querySelectorAll('source')].map((source) => [
        source.getAttribute('type'),
        widthsIn(source.getAttribute('srcset')),
      ]),
    );
    expect(offered).toEqual([
      [
        ['image/avif', ['640w', '1280w', '1920w']],
        ['image/webp', ['640w', '1280w', '1920w']],
      ],
      [
        ['image/avif', ['480w', '935w']],
        ['image/webp', ['480w', '935w']],
      ],
      [
        ['image/avif', ['480w', '780w']],
        ['image/webp', ['480w', '780w']],
      ],
    ]);
  });

  it('tells the browser how wide each is drawn: the lead up to 60rem, a tile a share of the window', async () => {
    const doc = await render();
    const sizes = [...doc.querySelectorAll('section picture')].map((picture) =>
      [...picture.querySelectorAll('source')].map((source) => source.getAttribute('sizes')),
    );
    const lead = '(min-width: 64rem) 60rem, 100vw';
    const tile = '(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 100vw';
    expect(sizes).toEqual([
      [lead, lead],
      [tile, tile],
      [tile, tile],
    ]);
  });

  // A tall lead is drawn narrower than the column, so its slot also names the picture's own width:
  // the browser then never draws it larger than its pixels.
  it('tells the browser that a tall lead is never wider than the picture itself', async () => {
    const doc = await render(screenshots.slice(2));
    const sizes = [...doc.querySelectorAll('.lead source, .lead img')].map((node) =>
      node.getAttribute('sizes'),
    );
    const own = 'min(100vw, 60rem, 780px)';
    expect(sizes).toEqual([own, own, own]);
  });

  // `sized-by-height` is global.css's class: a picture that carries it keeps the height its
  // attribute gives, so the page holds still while the picture loads.
  it('sizes a tall lead from its height, and no other picture', async () => {
    const tall = await render(screenshots.slice(2));
    const lead = tall.querySelector('.lead img');
    expect(lead?.classList.contains('sized-by-height')).toBe(true);
    expect([lead?.getAttribute('width'), lead?.getAttribute('height')]).toEqual(['780', '1688']);
    const mixed = await render();
    expect(mixed.querySelectorAll('.sized-by-height')).toHaveLength(0);
  });

  it('encodes every width of every screenshot at quality 80', async () => {
    const doc = await render();
    const qualities = [...doc.querySelectorAll('section source')].flatMap((source) =>
      qualitiesIn(source.getAttribute('srcset')),
    );
    // In each of two formats: three widths of the lead, and two of each of the two tiles.
    expect(qualities).toEqual(Array(14).fill('80'));
  });

  it('links every screenshot to its own full-size picture, and names the link by the picture alone', async () => {
    const doc = await render();
    const links = [...doc.querySelectorAll('section a')];
    expect(links).toHaveLength(3);
    const sources = [
      ['wide.png', '2560'],
      ['small.png', '935'],
      ['tall.png', '780'],
    ] as const;
    for (const [index, [name, width]] of sources.entries()) {
      const href = links[index]?.getAttribute('href');
      expect(href).toContain(name);
      // A PNG, and not a smaller copy: the address names no width, or the source's own.
      expect(queryOf(href).get('f')).toBe('png');
      expect([null, width]).toContain(queryOf(href).get('w'));
      expect(links[index]?.querySelectorAll('img')).toHaveLength(1);
      expect(textOf(links[index])).toBe('');
    }
  });

  it('puts a caption under a screenshot that has one, and nothing under one that has none', async () => {
    const doc = await render();
    const captions = [...doc.querySelectorAll('section figure')].map((figure) =>
      textOf(figure.querySelector('figcaption')),
    );
    expect(captions).toEqual([
      'The dashboard, part-way through a card.',
      undefined,
      'The same page at phone width.',
    ]);
  });

  it('renders no gallery for a single screenshot', async () => {
    const doc = await render(screenshots.slice(0, 1));
    expect(images(doc)).toHaveLength(1);
    expect(doc.querySelector('ul')).toBeNull();
  });

  // The styles cap the height of a tall lead only, so that a wide one is never boxed in.
  it('marks a lead that is taller than it is wide, and no other', async () => {
    const wide = await render();
    expect(wide.querySelector('.lead')?.classList.contains('tall')).toBe(false);
    const tall = await render(screenshots.slice(2));
    expect(tall.querySelector('.lead img')?.getAttribute('alt')).toBe('The dashboard on a phone.');
    expect(tall.querySelector('.lead')?.classList.contains('tall')).toBe(true);
    const square = await render([{ src: fakeShot('square', 800, 800), alt: 'A square picture.' }]);
    expect(square.querySelector('.lead')?.classList.contains('tall')).toBe(false);
  });

  // The viewer's own parts are no screenshots, so it stands beside the region and not in it.
  it('renders one picture viewer, outside the region, with Previous and Next for several', async () => {
    const doc = await render();
    const viewers = [...doc.querySelectorAll('dialog[data-lightbox]')];
    expect(viewers).toHaveLength(1);
    expect(viewers[0]?.getAttribute('aria-label')).toBe('Picture viewer');
    expect(doc.querySelector('section dialog')).toBeNull();
    const buttons = [...doc.querySelectorAll('dialog button')].map((button) => textOf(button));
    expect(buttons).toEqual(['Close', 'Previous', 'Next']);
  });

  it('gives the viewer of a single screenshot only Close', async () => {
    const doc = await render(screenshots.slice(0, 1));
    const buttons = [...doc.querySelectorAll('dialog button')].map((button) => textOf(button));
    expect(buttons).toEqual(['Close']);
  });

  it('makes each link an item of the viewer, with an id that says its place', async () => {
    const doc = await render();
    expect(read(doc, 'data-lightbox-item')).toEqual(['', '', '']);
    expect(read(doc, 'id')).toEqual(['shot-1', 'shot-2', 'shot-3']);
  });

  it('tells the viewer each picture’s size and caption, and of no camera', async () => {
    const doc = await render();
    expect(read(doc, 'data-width')).toEqual(['2560', '935', '780']);
    expect(read(doc, 'data-height')).toEqual(['1600', '628', '1688']);
    expect(read(doc, 'data-caption')).toEqual([
      'The dashboard, part-way through a card.',
      null,
      'The same page at phone width.',
    ]);
    expect(read(doc, 'data-exif')).toEqual([null, null, null]);
  });

  // The window's width, or the picture's own where that is less: it is never drawn larger.
  it('tells the viewer that no picture is wider than its own pixels', async () => {
    const doc = await render();
    expect(read(doc, 'data-sizes')).toEqual([
      'min(100vw, 2560px)',
      'min(100vw, 935px)',
      'min(100vw, 780px)',
    ]);
  });

  // The page draws the lead no wider than 60rem, and the viewer may draw it across a large window.
  it('gives the viewer the files the lead is shown from, and for a wide one a file at its own width', async () => {
    const wide = await render();
    const narrow = await render([{ src: fakeShot('laptop', 1600, 1000), alt: 'A laptop.' }]);
    for (const format of ['avif', 'webp']) {
      const shown = (doc: Document) =>
        doc.querySelector(`.lead source[type="image/${format}"]`)?.getAttribute('srcset');
      const offered = (doc: Document) =>
        doc.querySelector('.lead a')?.getAttribute(`data-${format}`);
      expect(offered(wide)?.startsWith(`${shown(wide)}, `)).toBe(true);
      expect(widthsIn(offered(wide))).toEqual(['640w', '1280w', '1920w', '2560w']);
      expect(qualitiesIn(offered(wide))).toEqual(Array(4).fill('80'));
      expect(offered(narrow)).toBe(shown(narrow));
    }
  });

  // A tile's own files are too small for a whole window.
  it('gives the viewer a tile’s files, one 1920 wide and one at its own width, none wider than its source', async () => {
    // The tall one leads here, so the wide one and the small one are tiles.
    const doc = await render([...screenshots.slice(2), ...screenshots.slice(0, 2)]);
    for (const format of ['avif', 'webp']) {
      const offered = read(doc, `data-${format}`).slice(1);
      expect(offered.map(widthsIn)).toEqual([
        ['480w', '960w', '1920w', '2560w'],
        ['480w', '935w'],
      ]);
      for (const srcset of offered) {
        const addresses = (srcset ?? '').split(', ').map((entry) => queryOf(entry.split(' ')[0]));
        expect(addresses.map((query) => query.get('f'))).toEqual(addresses.map(() => format));
        expect(qualitiesIn(srcset)).toEqual(addresses.map(() => '80'));
      }
      // The same files as the tile's for the widths it has, so nothing is built twice.
      const tile = doc.querySelector(`ul source[type="image/${format}"]`)?.getAttribute('srcset');
      expect(offered[0]?.startsWith(`${tile}, `)).toBe(true);
    }
  });

  it('writes no style attribute', async () => {
    const doc = await render();
    expect(doc.querySelector('[style]')).toBeNull();
  });
});
