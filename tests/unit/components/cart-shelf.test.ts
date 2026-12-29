import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'astro/types';
import CartShelf from '../../../src/components/CartShelf.astro';
import { makeAlbum, makePhoto } from '../../support/photo-manifest';
import { fakeShot } from '../../support/product-shots';
import { renderHtml, textOf } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const shelf = {
  no: 2,
  of: 29,
  href: '/side-projects/tide-tracker',
  name: 'Tide Tracker',
  hue: 4,
  emblem: 'code',
  kind: 'Command-line tool',
  badge: 'Public source',
  cover: fakeShot('tide', 2560, 1600),
  lead: 'Tide tables in your terminal.',
  summary: 'A command-line tide table for the east coast.',
  stack: ['Go', 'Make'],
};
const render = (extra: object = {}) => renderHtml(CartShelf, { ...shelf, ...extra });
const stageOf = (doc: Document) => doc.querySelector('li > .shelf-stage');

// What a screen reader is left with: every run of text that is not hidden from it, in order.
const read = (doc: Document): string[] => {
  for (const hidden of doc.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  const runs = (node: Node): string[] =>
    node.nodeType === 3 ? [node.textContent ?? ''] : [...node.childNodes].flatMap(runs);
  const item = doc.querySelector('li');
  return item ? runs(item).flatMap((run) => run.trim() || []) : [];
};

describe('CartShelf', () => {
  it('is an item of a list and a shelf, with the id a light of the rail leads to', async () => {
    const doc = await render();
    const item = doc.querySelector('li');
    expect(item?.getAttribute('class')?.split(' ')).toEqual(['shelf', 'cart-shelf']);
    expect(item?.hasAttribute('data-shelf')).toBe(true);
    expect(item?.id).toBe('row-tide-tracker');
    expect(doc.body.children).toHaveLength(1);
  });

  it('has its title line, and under it a stage with the cartridge and then the text', async () => {
    const doc = await render();
    expect(
      [...(doc.querySelector('li')?.children ?? [])].map(
        (part) => part.getAttribute('class')?.split(' ')[0],
      ),
    ).toEqual(['shelf-line', 'shelf-stage']);
    expect(
      [...(stageOf(doc)?.children ?? [])].map((part) => part.getAttribute('class')?.split(' ')[0]),
    ).toEqual(['cart', 'cart-shelf-text']);
  });

  it('numbers itself, and names itself in an h2 that holds the entry’s one link', async () => {
    const doc = await render();
    expect(textOf(doc.querySelector('.shelf-no'))).toBe('02 / 29');
    expect([...doc.querySelectorAll('a')].map((a) => [textOf(a), a.getAttribute('href')])).toEqual([
      ['Tide Tracker', '/side-projects/tide-tracker'],
    ]);
    expect(doc.querySelectorAll('.shelf-line > h2 > a')).toHaveLength(1);
    expect(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')).toHaveLength(1);
  });

  it('says Open at the far end of the line, for the eye alone', async () => {
    const doc = await render();
    const end = doc.querySelector('.shelf-line > .shelf-all');
    expect([textOf(end), end?.getAttribute('aria-hidden'), end?.tagName]).toEqual([
      'Open',
      'true',
      'SPAN',
    ]);
  });

  it('draws the front of the cartridge, in the entry’s hue, as is the stage', async () => {
    const doc = await render();
    const cart = stageOf(doc)?.querySelector('.cart');
    expect(cart?.querySelectorAll('.cart-face')).toHaveLength(1);
    expect([cart?.getAttribute('data-hue'), stageOf(doc)?.getAttribute('data-hue')]).toEqual([
      '4',
      '4',
    ]);
    expect(cart?.querySelector('.cart-emblem')?.getAttribute('data-emblem')).toBe('code');
    expect(textOf(cart?.querySelector('.title'))).toBe('Tide Tracker');
    expect(cart?.querySelector('.title')?.getAttribute('aria-hidden')).toBe('true');
    expect(textOf(cart?.querySelector('.facts > .kind'))).toBe('Command-line tool');
    expect(textOf(cart?.querySelector('.facts > .source-badge'))).toBe('Public source');
    expect(cart?.querySelector('.facts')?.closest('[aria-hidden]')).toBeNull();
    expect(cart?.querySelectorAll('.summary')).toHaveLength(0);
  });

  it('gives the lead, the summary and the stack, in that order', async () => {
    const doc = await render();
    const text = doc.querySelector('.cart-shelf-text');
    expect(
      [...(text?.children ?? [])].map((part) => part.getAttribute('class')?.split(' ')[0]),
    ).toEqual(['cart-shelf-lead', 'cart-shelf-summary', 'stack-tags']);
    expect(textOf(text?.querySelector('.cart-shelf-lead'))).toBe('Tide tables in your terminal.');
    expect(textOf(text?.querySelector('.cart-shelf-summary'))).toBe(
      'A command-line tide table for the east coast.',
    );
    expect([...(text?.querySelectorAll('.stack-tags > li') ?? [])].map(textOf)).toEqual([
      'Go',
      'Make',
    ]);
  });

  it.each([
    ['no lead', { lead: undefined }, ['cart-shelf-summary', 'stack-tags']],
    ['no stack', { stack: undefined }, ['cart-shelf-lead', 'cart-shelf-summary']],
    ['an empty stack', { stack: [] }, ['cart-shelf-lead', 'cart-shelf-summary']],
  ])('with %s leaves it out', async (_, extra, parts) => {
    const doc = await render(extra);
    const text = doc.querySelector('.cart-shelf-text');
    expect(
      [...(text?.children ?? [])].map((part) => part.getAttribute('class')?.split(' ')[0]),
    ).toEqual(parts);
  });

  it('tells a screen reader the name once, the facts, the lead, the summary and the stack', async () => {
    const doc = await render();
    expect(read(doc)).toEqual([
      'Tide Tracker',
      'Command-line tool',
      'Public source',
      'Tide tables in your terminal.',
      'A command-line tide table for the east coast.',
      'Go',
      'Make',
    ]);
  });

  it.each([
    [1, 'eager'],
    [2, 'eager'],
    [3, 'lazy'],
    [29, 'lazy'],
  ])('asks for the picture of shelf %i: %s', async (no, loading) => {
    const shot = await render({ no });
    expect(shot.querySelector('img')?.getAttribute('loading')).toBe(loading);
    const photo = await render({ no, cover: undefined, photo: makeAlbum().photos[0] });
    expect(photo.querySelector('img')?.getAttribute('loading')).toBe(loading);
  });

  // As wide as the cartridge is drawn: 23rem beside the text, 21rem at most above it, and on a
  // phone what the window leaves.
  const DRAWN = '(min-width: 52.5rem) 23rem, (min-width: 25.25rem) 21rem, calc(100vw - 4rem)';

  it('says how wide its picture is drawn, a screenshot and a photo alike', async () => {
    for (const extra of [{}, { cover: undefined, photo: makeAlbum().photos[0] }]) {
      const doc = await render(extra);
      const sizes = [...doc.querySelectorAll('source')].map((source) =>
        source.getAttribute('sizes'),
      );
      expect(sizes).toEqual([DRAWN, DRAWN]);
    }
  });

  it.each([
    [false, 'shot'],
    [true, 'shot cover-photo'],
  ])('cuts a cover with coverIsShot %s as %s', async (coverIsShot, look) => {
    const doc = await render({ coverIsShot });
    expect(doc.querySelector('.cart img')?.getAttribute('class')).toBe(look);
  });

  // An album's cover is one of its photos: cut from its middle, with what it shows.
  it('pictures an album with its cover photo', async () => {
    const photo = makeAlbum().photos[0];
    const doc = await render({ cover: undefined, photo, emblem: 'camera' });
    const img = doc.querySelector('.cart img');
    expect(img?.getAttribute('class')?.split(' ').slice(0, 2)).toEqual(['shot', 'cover-photo']);
    expect(img?.getAttribute('alt')).toBe(photo?.alt);
  });

  it('with no picture has a cartridge without one', async () => {
    const doc = await render({ cover: undefined });
    expect(doc.querySelectorAll('img')).toHaveLength(0);
    expect(doc.querySelector('.cart')?.classList.contains('cart--flat')).toBe(true);
  });

  it('writes no style attribute', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('[style]')).toHaveLength(0);
  });

  // The cartridge goes to the slot, and the shelf stays where it is.
  it('is a card whose cartridge is what flies', async () => {
    const doc = await render();
    expect(doc.querySelector('li')?.hasAttribute('data-plug-card')).toBe(true);
    expect(doc.querySelectorAll('[data-plug-flyer]')).toHaveLength(1);
    expect(doc.querySelector('[data-plug-flyer]')?.classList.contains('cart')).toBe(true);
  });
});

// Read by the type check of `npm run lint`: two pictures would stand in one cartridge.
describe('the type of CartShelf', () => {
  type Given = ComponentProps<typeof CartShelf>;
  const entry = {
    no: 1,
    of: 1,
    href: '/photos/walk',
    name: 'Walk',
    hue: 1,
    emblem: 'camera',
    summary: 'A walk.',
  } as const;
  const cover = fakeShot('walk', 1600, 1000);
  const photo = makePhoto();

  it('takes a cover or a photo, or neither, and never both', () => {
    const covered: Given = { ...entry, cover, coverIsShot: true };
    const photographed: Given = { ...entry, photo };
    const bare: Given = { ...entry };
    // @ts-expect-error -- a cartridge has one picture
    const both: Given = { ...entry, cover, photo };
    expect([covered, photographed, bare, both]).toHaveLength(4);
  });
});
