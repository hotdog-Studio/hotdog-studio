import { describe, expect, it } from 'vitest';
import CartMore from '../../../src/components/CartMore.astro';
import { fakeShot, qualitiesIn, widthsIn } from '../../support/project-shots';
import { renderHtml, textOf } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const entry = (name: string, slug: string, extra: object = {}) => ({
  name,
  href: `/projects/${slug}`,
  kind: `${name} kind`,
  badge: 'Open source',
  cover: fakeShot(slug, 2560, 1600),
  coverIsShot: false,
  ...extra,
});
const tide = entry('Tide Tracker', 'tide');
const plant = entry('Plant Pal', 'plant', { kind: undefined, badge: 'Private source' });
const kite = entry('Kite Log', 'kite', { coverIsShot: true });
const moss = entry('Moss Map', 'moss', { cover: undefined });
const props = {
  id: 'things',
  heading: 'Things I made',
  emblem: 'code',
  entries: [tide, plant, kite, moss],
  own: '/projects/plant',
};
const render = (extra: object = {}) => renderHtml(CartMore, { ...props, ...extra });
const items = (doc: Document) => [...doc.querySelectorAll('section ul > li')];

describe('CartMore', () => {
  it('is a section labelled by the heading it is given', async () => {
    const doc = await render();
    const section = doc.querySelector('section');
    const heading = section?.querySelector('h2');
    expect(textOf(heading)).toBe('Things I made');
    expect(heading?.id).toBe('things-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('things-heading');
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list a list', async () => {
    const doc = await render();
    const list = doc.querySelector('section > ul');
    expect([list?.getAttribute('role'), list?.classList.contains('cart-more')]).toEqual([
      'list',
      true,
    ]);
    expect(items(doc).every((item) => item.classList.contains('cart-more-item'))).toBe(true);
  });

  it('leaves the page’s own entry out, and keeps the others in order, each in its own colour', async () => {
    const doc = await render();
    expect(
      items(doc).map((item) => [
        textOf(item.querySelector('h3')),
        item.querySelector('.cart')?.getAttribute('data-hue'),
      ]),
    ).toEqual([
      ['Tide Tracker', '1'],
      ['Kite Log', '3'],
      ['Moss Map', '4'],
    ]);
  });

  // The cartridge as the home page draws it, its A side alone.
  it('gives each the front of its cartridge, with its one link, its facts and its emblem', async () => {
    const doc = await render({ own: '/projects/tide' });
    const [first] = items(doc);
    expect(first?.querySelectorAll('.cart-face')).toHaveLength(1);
    expect(first?.querySelectorAll('.cart-body, .summary, p')).toHaveLength(0);
    expect(
      [...(first?.querySelectorAll('a') ?? [])].map((a) => [textOf(a), a.getAttribute('href')]),
    ).toEqual([['Plant Pal', '/projects/plant']]);
    expect(textOf(first?.querySelector('.facts'))).toBe('Private source');
    expect(first?.querySelector('.cart-emblem')?.getAttribute('data-emblem')).toBe('code');
  });

  it('pictures each with its cover, cut as the cover asks, and lazily', async () => {
    const doc = await render({ own: '/projects/plant' });
    const pictures = items(doc).map((item) => item.querySelector('img'));
    expect(pictures.map((img) => img?.getAttribute('class') ?? null)).toEqual([
      'shot',
      'shot cover-photo',
      null,
    ]);
    expect(pictures[0]?.getAttribute('loading')).toBe('lazy');
    expect(pictures[0]?.getAttribute('alt')).toBe('');
  });

  // A cartridge here is 15rem wide at the most, so it asks for no more picture than that.
  it('says each picture is drawn 15rem wide', async () => {
    const doc = await render();
    const sources = [...doc.querySelectorAll('source')];
    expect(sources).not.toHaveLength(0);
    expect(sources.every((source) => source.getAttribute('sizes') === '15rem')).toBe(true);
    expect(widthsIn(sources[0]?.getAttribute('srcset'))).toEqual(['480w', '960w']);
  });

  // As a screenshot is, or its small print would come out soft.
  it('asks for every picture at the quality of a screenshot', async () => {
    const doc = await render();
    const qualities = [...doc.querySelectorAll('source')].flatMap((source) =>
      qualitiesIn(source.getAttribute('srcset')),
    );
    expect(qualities).toHaveLength(8);
    expect([...new Set(qualities)]).toEqual(['80']);
  });

  it.each([
    ['no entry at all', []],
    ['only the page’s own', [plant]],
  ])('renders nothing with %s', async (_, entries) => {
    const doc = await render({ entries });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });

  it('writes no style attribute', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('[style]')).toHaveLength(0);
  });

  it('says which list it is, which are its cards and what of each flies', async () => {
    const doc = await render();
    expect(doc.querySelector('section')?.hasAttribute('data-plug-stage')).toBe(true);
    expect(items(doc).every((item) => item.hasAttribute('data-plug-card'))).toBe(true);
    const flyers = items(doc).map((item) => item.querySelector('[data-plug-flyer]')?.className);
    expect(flyers).toHaveLength(3);
    expect(flyers.every((name) => name?.split(' ').includes('cart'))).toBe(true);
    const scripts = [...doc.querySelectorAll('script')].map((script) => script.getAttribute('src'));
    expect(scripts).toContainEqual(expect.stringContaining('/PlugIn.astro'));
  });
});
