import { describe, expect, it } from 'vitest';
import Cartridge from '../../../src/components/Cartridge.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const cart = {
  href: '/side-projects/tide-tracker',
  title: 'Tide Tracker',
  kind: 'Command-line tool',
  badge: 'Public source',
  hue: 4,
  emblem: 'code',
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

  // Copies for the eye: a screen reader reads picture, title, facts and body, each once. The body
  // takes the picture's place, so the copies stand where the A side has what they copy.
  it('has the body, the title and the facts on the B side, the two copies hidden', async () => {
    const doc = await render();
    const label = doc.querySelector('.cart-b .cart-label');
    expect(parts(label)).toEqual(['cart-body', 'title', 'facts']);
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

  it('draws the emblem of its kind, and some ridges, in the top band of each face', async () => {
    const doc = await render();
    const tops = [...doc.querySelectorAll('.cart-face > .cart-top')];
    expect(tops).toHaveLength(2);
    for (const top of tops) {
      expect(top.querySelectorAll('svg.cart-emblem[data-emblem="code"]')).toHaveLength(1);
      expect(top.querySelectorAll('.cart-ridges')).toHaveLength(1);
    }
  });

  it('hides its top bands and its pins from assistive technology', async () => {
    const doc = await render();
    const bands = [...doc.querySelectorAll('.cart-top, .cart-pins')];
    expect(bands).toHaveLength(3);
    expect(bands.every((band) => band.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('has its pins at the foot of the A side alone, as a cartridge has none on its back', async () => {
    const doc = await render();
    expect(doc.querySelector('.cart-a')?.lastElementChild?.className).toBe('cart-pins');
    expect(doc.querySelectorAll('.cart-b .cart-pins')).toHaveLength(0);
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
    expect(doc.querySelectorAll('svg.cart-emblem')).toHaveLength(1);
  });

  it.each([1, 5])('says its colour, %i, on itself, as an attribute', async (hue) => {
    const doc = await render({ hue });
    expect(doc.querySelector('.cart')?.getAttribute('data-hue')).toBe(String(hue));
    expect(doc.querySelectorAll('[data-hue]')).toHaveLength(1);
  });

  it('draws the emblem it is given in the top band of each face', async () => {
    const doc = await render({ emblem: 'camera' });
    const bands = [...doc.querySelectorAll('.cart-face > [data-cart-top]')];
    expect(bands).toHaveLength(2);
    for (const band of bands) {
      expect(band.classList.contains('cart-top')).toBe(true);
      expect(band.querySelectorAll('svg.cart-emblem > circle.emblem-dot')).toHaveLength(1);
    }
  });

  // A picture of a cartridge, for a caller that hides it from assistive technology.
  describe('without an address', () => {
    const bare = (slots?: Record<string, string>) => render({ href: undefined }, slots);

    it('is a plain box, which covers nothing', async () => {
      const doc = await bare();
      const root = doc.querySelector('.cart');
      expect([root?.tagName, root?.classList.contains('link-card')]).toEqual(['DIV', false]);
      expect(doc.querySelectorAll('article')).toHaveLength(0);
    });

    it.each([
      ['a picture', { picture, default: body }],
      ['no picture', { default: body }],
    ])(
      'with %s has its title in a span, and no heading, link or anything to focus',
      async (_, slots) => {
        const doc = await bare(slots);
        const title = doc.querySelector('.cart-a .cart-label > .title');
        expect([title?.tagName, title?.textContent?.trim()]).toEqual(['SPAN', 'Tide Tracker']);
        expect(
          doc.querySelectorAll('h1, h2, h3, h4, h5, h6, a, button, input, [tabindex]'),
        ).toHaveLength(0);
      },
    );
  });

  // On a shelf of a list: the shelf's title line has the name, the link and the heading, so the
  // label's copy is for the eye, and the facts are said nowhere else.
  describe('with a title that is a copy of one said elsewhere', () => {
    const copy = (slots?: Record<string, string>) =>
      render({ href: undefined, front: true, titleCopy: true }, slots);

    it.each([
      ['a picture', { picture }],
      ['no picture', {}],
    ])('with %s hides its title from assistive technology, and only that', async (_, slots) => {
      const doc = await copy(slots);
      const title = doc.querySelector('.cart-a .cart-label > .title');
      expect([title?.tagName, title?.textContent?.trim()]).toEqual(['SPAN', 'Tide Tracker']);
      expect(title?.getAttribute('aria-hidden')).toBe('true');
      expect(doc.querySelectorAll('h1, h2, h3, h4, h5, h6, a')).toHaveLength(0);
      expect(doc.querySelector('.facts')?.closest('[aria-hidden]')).toBeNull();
      expect(facts(doc.querySelector('.facts'))).toEqual(['Command-line tool', 'Public source']);
    });

    it('is not hidden unless it is said to be a copy', async () => {
      const doc = await render({ href: undefined }, { picture });
      expect(doc.querySelector('.cart-a .title')?.hasAttribute('aria-hidden')).toBe(false);
    });
  });

  describe('of which the front alone is asked for', () => {
    it('has its A side, and renders nothing of the body it is given', async () => {
      const doc = await render({ front: true });
      expect(doc.querySelectorAll('.cart-face')).toHaveLength(1);
      expect(parts(doc.querySelector('.cart-a .cart-label'))).toEqual(['shot', 'title', 'facts']);
      expect(doc.querySelectorAll('.summary, .cart-body, .cart-title-copy')).toHaveLength(0);
      expect(doc.querySelector('.cart')?.classList.contains('cart--flat')).toBe(false);
    });

    it('with no picture has one face, with the title and the facts', async () => {
      const doc = await render({ front: true }, { default: body });
      expect(doc.querySelector('.cart')?.classList.contains('cart--flat')).toBe(true);
      expect(doc.querySelectorAll('.cart-face')).toHaveLength(1);
      expect(parts(doc.querySelector('.cart-a .cart-label'))).toEqual(['title', 'facts']);
      expect(doc.querySelectorAll('.summary')).toHaveLength(0);
    });
  });

  it('hides nothing and writes no style attribute', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('[hidden], [style]')).toHaveLength(0);
  });

  it('is marked as what flies only where its caller says so', async () => {
    const marked = async (flyer: boolean) =>
      (await render({ flyer })).querySelector('.cart')?.hasAttribute('data-plug-flyer');
    expect([await marked(true), await marked(false)]).toEqual([true, false]);
  });
});
