import { describe, expect, it } from 'vitest';
import ProductShots from '../../../src/components/ProductShots.astro';
import { fakeShot, textOf, widthsIn } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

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

  it('links every screenshot to its own full-size picture, and names the link by the picture alone', async () => {
    const doc = await render();
    const links = [...doc.querySelectorAll('section a')];
    expect(links).toHaveLength(3);
    for (const [index, name] of ['wide.png', 'small.png', 'tall.png'].entries()) {
      expect(links[index]?.getAttribute('href')).toContain(name);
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

  it('writes no style attribute', async () => {
    const doc = await render();
    expect(doc.querySelector('[style]')).toBeNull();
  });
});
