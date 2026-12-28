import { describe, expect, it } from 'vitest';
import Cartridge from '../../../src/components/Cartridge.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const cart = {
  href: '/side-projects/tide-tracker',
  title: 'Tide Tracker',
  kind: 'Command-line tool',
  badge: 'Public source',
};
const picture = '<img class="shot" src="/tide.png" alt="">';
const body = '<p class="summary">A tide table for the east coast.</p>';
const render = (
  props: Record<string, unknown> = {},
  slots: Record<string, string> = { picture, default: body },
) => renderHtml(Cartridge, { ...cart, ...props }, slots);

// What a label holds, in order, in a word for each part.
const parts = (label: Element | null | undefined) =>
  [...(label?.children ?? [])].map((part) => part.getAttribute('class')?.split(' ')[0]);
const facts = (element: Element | null | undefined) =>
  [...(element?.children ?? [])].map((fact) => fact.textContent);

describe('Cartridge', () => {
  it('is a link card of two faces when it has a picture', async () => {
    const doc = await render();
    const article = doc.querySelector('article');
    expect([
      article?.classList.contains('cart'),
      article?.classList.contains('link-card'),
      article?.classList.contains('cart--flat'),
    ]).toEqual([true, true, false]);
    expect([...doc.querySelectorAll('article > .cart-face')].map((face) => face.className)).toEqual(
      [expect.stringContaining('cart-a'), expect.stringContaining('cart-b')],
    );
  });

  it('has one link, in the A side’s h3, named by the title', async () => {
    const doc = await render();
    expect(
      [...doc.querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([['Tide Tracker', '/side-projects/tide-tracker']]);
    expect(doc.querySelectorAll('.cart-a .cart-label > h3.title > a')).toHaveLength(1);
  });

  it('puts the picture, the title and the facts on the A side', async () => {
    const doc = await render();
    const label = doc.querySelector('.cart-a .cart-label');
    expect(parts(label)).toEqual(['shot', 'title', 'facts']);
    expect(facts(label?.querySelector('.facts'))).toEqual(['Command-line tool', 'Public source']);
    expect(label?.querySelector('.facts > .kind')?.textContent).toBe('Command-line tool');
    expect(label?.querySelector('.facts > .source-badge')?.textContent).toBe('Public source');
  });

  // Copies for the eye: a screen reader reads picture, title, facts and body, each once.
  it('copies the title and the facts to the B side, hidden from assistive technology', async () => {
    const doc = await render();
    const label = doc.querySelector('.cart-b .cart-label');
    expect(parts(label)).toEqual(['title', 'cart-body', 'facts']);
    const title = label?.querySelector('.cart-title-copy');
    expect([title?.textContent, title?.getAttribute('aria-hidden')]).toEqual([
      'Tide Tracker',
      'true',
    ]);
    expect(label?.querySelector('.facts')?.getAttribute('aria-hidden')).toBe('true');
    expect(facts(label?.querySelector('.facts'))).toEqual(['Command-line tool', 'Public source']);
  });

  it('does not hide the body, which is on the B side alone', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('.summary')).toHaveLength(1);
    const summary = doc.querySelector('.cart-b .cart-body > .summary');
    expect(summary?.textContent).toBe('A tide table for the east coast.');
    expect(summary?.closest('[aria-hidden]')).toBeNull();
  });

  it('draws the contacts of a smart card in the top band of each face', async () => {
    const doc = await render();
    const tops = [...doc.querySelectorAll('.cart-face > .cart-top')];
    expect(tops).toHaveLength(2);
    for (const top of tops) {
      expect(top.querySelectorAll('svg.cart-chip > rect.chip-body')).toHaveLength(1);
      expect(top.querySelectorAll('svg.cart-chip > path.chip-lines')).toHaveLength(1);
      expect(top.querySelectorAll('.cart-ridges')).toHaveLength(1);
    }
  });

  it('hides the top band and the pins of both faces from assistive technology', async () => {
    const doc = await render();
    const bands = [...doc.querySelectorAll('.cart-top, .cart-pins')];
    expect(bands).toHaveLength(4);
    expect(bands.every((band) => band.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it.each([
    [{ kind: undefined }, ['Public source']],
    [{ badge: undefined }, ['Command-line tool']],
  ])('with %o shows the other fact alone', async (props, expected) => {
    const doc = await render(props);
    expect([...doc.querySelectorAll('.facts')].map(facts)).toEqual([expected, expected]);
  });

  it('has no facts line at all with neither a kind nor a badge', async () => {
    const doc = await render({ kind: undefined, badge: undefined });
    expect(doc.querySelectorAll('.facts')).toHaveLength(0);
  });

  // A picture slot that a page gives and leaves empty, as for a study with no cover, is no picture.
  it.each([
    ['no picture', { default: body }],
    ['a picture of nothing', { picture: '\n  ', default: body }],
  ])('with %s has one face, its A side, with the body on it', async (_, slots) => {
    const doc = await render({}, slots);
    expect(doc.querySelector('article')?.classList.contains('cart--flat')).toBe(true);
    expect(doc.querySelectorAll('.cart-face')).toHaveLength(1);
    expect(parts(doc.querySelector('.cart-a .cart-label'))).toEqual([
      'title',
      'cart-body',
      'facts',
    ]);
    expect(doc.querySelectorAll('a')).toHaveLength(1);
    expect(doc.querySelectorAll('.cart-title-copy')).toHaveLength(0);
    expect(doc.querySelector('.summary')?.closest('[aria-hidden]')).toBeNull();
    expect(doc.querySelectorAll('svg.cart-chip')).toHaveLength(1);
  });

  it('hides nothing and writes no style attribute', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('[hidden], [style]')).toHaveLength(0);
  });
});
