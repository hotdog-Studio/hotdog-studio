import { describe, expect, it } from 'vitest';
import CardDeck from '../../../src/components/CardDeck.astro';
import { renderHtml } from '../../support/render';

// Not the home page's values, so a component that hard-codes them can't pass.
const deck = { id: 'boats', heading: 'Boats I built', count: 3, no: 2, of: 5 };
const slots = {
  default: '<li data-card>One</li><li data-card>Two</li>',
  backdrops: '<div data-backdrop>Water</div>',
  end: '<a href="/boats">All boats</a>',
};
const render = (props: Record<string, unknown> = {}) =>
  renderHtml(CardDeck, { ...deck, ...props }, slots);

describe('CardDeck', () => {
  it('is a section labelled by the heading it is given', async () => {
    const doc = await render();
    const section = doc.querySelector('section[data-deck]');
    const heading = section?.querySelector('h2');
    expect(heading?.textContent).toBe('Boats I built');
    expect(heading?.id).toBe('boats-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('boats-heading');
    expect(section?.classList.contains('deck')).toBe(true);
  });

  // Safari drops the list role from a list with no bullets.
  it('holds what it is given in a list that stays a list, on a stage', async () => {
    const doc = await render();
    const list = doc.querySelector('.deck-stage > ul[data-deck-cards]');
    expect(list?.getAttribute('role')).toBe('list');
    expect(list?.querySelectorAll(':scope > [data-card]')).toHaveLength(2);
    expect(
      ['deck-cards', 'card-grid', 'bare-list'].every((name) => list?.classList.contains(name)),
    ).toBe(true);
  });

  it('puts the backdrops behind the cards, hidden from assistive technology', async () => {
    const doc = await render();
    const backdrops = doc.querySelector('.deck-stage > .deck-backdrops');
    expect(backdrops?.getAttribute('aria-hidden')).toBe('true');
    expect(backdrops?.querySelectorAll(':scope > [data-backdrop]')).toHaveLength(1);
    expect(backdrops?.nextElementSibling?.matches('ul[data-deck-cards]')).toBe(true);
  });

  it('is a shelf, which a light of the rail can lead to', async () => {
    const section = (await render()).querySelector('section');
    expect(section?.id).toBe('boats');
    expect(section?.hasAttribute('data-shelf')).toBe(true);
  });

  it("has the shelf's title line, then the stage and the status", async () => {
    const doc = await render();
    const parts = [...doc.querySelectorAll('section > *')].map((part) => part.className);
    expect(parts).toEqual([
      expect.stringContaining('shelf-line'),
      expect.stringContaining('deck-stage shelf-stage'),
      expect.stringContaining('deck-status'),
    ]);
  });

  it('puts its number and heading in the title line, and what it is given at the far end', async () => {
    const line = (await render()).querySelector('section > .shelf-line');
    expect(line?.querySelector('.shelf-no')?.textContent).toBe('02 / 05');
    expect(line?.querySelector(':scope > h2')?.textContent).toBe('Boats I built');
    expect(line?.lastElementChild?.getAttribute('href')).toBe('/boats');
  });

  it('has no button and no control, and an empty status', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('button, input, svg, [data-deck-controls]')).toHaveLength(0);
    const status = doc.querySelector('p[data-deck-status]');
    expect([status?.getAttribute('role'), status?.textContent]).toEqual(['status', '']);
  });

  it('gives a deck of one card no status, there being nothing to turn to', async () => {
    const doc = await render({ count: 1 });
    expect(doc.querySelector('section h2')).not.toBeNull();
    expect(doc.querySelector('.deck-stage ul[data-deck-cards]')).not.toBeNull();
    expect(doc.querySelectorAll('[data-deck-status]')).toHaveLength(0);
  });

  it('lies in a pile when it is told to', async () => {
    const section = (await render({ layout: 'pile' })).querySelector('section');
    expect([...(section?.classList ?? [])]).toEqual(['deck', 'shelf', 'deck--pile']);
  });

  it.each([
    ['by default', {}],
    ['as a fan', { layout: 'fan' }],
  ])('adds nothing to the deck %s', async (_how, props) => {
    const section = (await render(props)).querySelector('section');
    expect([...(section?.classList ?? [])]).toEqual(['deck', 'shelf']);
  });

  it('renders nothing for a deck of no cards', async () => {
    const doc = await renderHtml(CardDeck, { ...deck, count: 0 });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });

  // The content policy blocks a style attribute.
  it.each([1, 3])('of %i cards hides nothing and sets no style attribute', async (count) => {
    const doc = await render({ count });
    expect(doc.querySelectorAll('[hidden], [style]')).toHaveLength(0);
  });

  // What the plug-in reads of a list of cards, and the script that reads it.
  it('says that it is a list of cards, and loads the script that sends a card’s cartridge', async () => {
    const doc = await render();
    expect(doc.querySelector('section')?.hasAttribute('data-plug-stage')).toBe(true);
    const scripts = [...doc.querySelectorAll('script')].map((script) => script.getAttribute('src'));
    expect(scripts).toContainEqual(expect.stringContaining('/PlugIn.astro'));
  });
});
