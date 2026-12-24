import { describe, expect, it } from 'vitest';
import ProductCard from '../../../src/components/ProductCard.astro';
import { fakeShot, qualitiesIn, textOf, widthsIn } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const card = {
  href: '/products/tide-tracker',
  name: 'Tide Tracker',
  summary: 'A command-line tide table for the east coast.',
  kind: 'Command-line tool',
  sourceLabel: 'Open source',
  shot: fakeShot('lead', 2560, 1600),
  loading: 'lazy',
};

describe('ProductCard', () => {
  it('links its heading, an h3 by default, to the product page', async () => {
    const doc = await renderHtml(ProductCard, card);
    const link = doc.querySelector('article h3 a');
    expect(textOf(link)).toBe('Tide Tracker');
    expect(link?.getAttribute('href')).toBe('/products/tide-tracker');
  });

  it('renders the heading as an h2 when headingLevel is 2', async () => {
    const doc = await renderHtml(ProductCard, { ...card, headingLevel: 2 });
    expect(doc.querySelector('article h2 a')?.getAttribute('href')).toBe('/products/tide-tracker');
    expect(doc.querySelector('h3')).toBeNull();
  });

  it('shows the summary, the kind and the source badge it is given', async () => {
    const doc = await renderHtml(ProductCard, { ...card, sourceLabel: 'Private source' });
    expect(textOf(doc.querySelector('article'))).toContain(
      'A command-line tide table for the east coast.',
    );
    expect(textOf(doc.querySelector('article .kind'))).toBe('Command-line tool');
    expect(textOf(doc.querySelector('article .source-badge'))).toBe('Private source');
  });

  // The whole card is one link, named by the product. The screenshot is decoration beside it.
  it('has one link, and keeps the picture out of its name', async () => {
    const doc = await renderHtml(ProductCard, card);
    expect(doc.querySelectorAll('article a')).toHaveLength(1);
    expect(doc.querySelector('article a img')).toBeNull();
    expect(doc.querySelector('article img')?.getAttribute('alt')).toBe('');
  });

  it('offers the picture as AVIF then WebP at 480 and 960 wide, sized by its source', async () => {
    const doc = await renderHtml(ProductCard, card);
    const sources = [...doc.querySelectorAll('article picture source')];
    expect(sources.map((source) => source.getAttribute('type'))).toEqual([
      'image/avif',
      'image/webp',
    ]);
    for (const source of sources) {
      expect(widthsIn(source.getAttribute('srcset'))).toEqual(['480w', '960w']);
    }
    const img = doc.querySelector('article img');
    expect([img?.getAttribute('width'), img?.getAttribute('height')]).toEqual(['2560', '1600']);
  });

  it('tells the browser how wide the picture is drawn', async () => {
    const doc = await renderHtml(ProductCard, card);
    const sizes = [...doc.querySelectorAll('article picture source')].map((source) =>
      source.getAttribute('sizes'),
    );
    const drawn = '(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 100vw';
    expect(sizes).toEqual([drawn, drawn]);
  });

  it('encodes every width of the picture at quality 80', async () => {
    const doc = await renderHtml(ProductCard, card);
    const qualities = [...doc.querySelectorAll('article picture source')].flatMap((source) =>
      qualitiesIn(source.getAttribute('srcset')),
    );
    // Two widths in each of two formats.
    expect(qualities).toEqual(['80', '80', '80', '80']);
  });

  it('never offers the picture wider than its source', async () => {
    const doc = await renderHtml(ProductCard, { ...card, shot: fakeShot('small', 600, 400) });
    const source = doc.querySelector('article picture source');
    expect(widthsIn(source?.getAttribute('srcset'))).toEqual(['480w', '600w']);
  });

  it.each(['eager', 'lazy'])('loads the picture as it is told to: %s', async (loading) => {
    const doc = await renderHtml(ProductCard, { ...card, loading });
    expect(doc.querySelector('article img')?.getAttribute('loading')).toBe(loading);
  });

  it('writes no style attribute', async () => {
    const doc = await renderHtml(ProductCard, card);
    expect(doc.querySelector('[style]')).toBeNull();
  });

  // The shared stylesheet's whole-card link rules hang on these two class names.
  it('is a link card, with its link in the title', async () => {
    const doc = await renderHtml(ProductCard, card);
    expect(doc.querySelectorAll('article.link-card .title a')).toHaveLength(1);
  });
});
