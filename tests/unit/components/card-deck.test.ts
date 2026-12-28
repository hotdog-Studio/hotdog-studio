import { describe, expect, it } from 'vitest';
import CardDeck from '../../../src/components/CardDeck.astro';
import { renderHtml } from '../../support/render';

// Not the home page's values, so a component that hard-codes them can't pass.
const deck = { id: 'boats', heading: 'Boats I built', count: 3, cards: 'pictures' };
const slots = { default: '<li data-card>One</li><li data-card>Two</li>' };
const render = (props: Record<string, unknown> = {}) =>
  renderHtml(CardDeck, { ...deck, ...props }, slots);

const buttonNames = (doc: Document) =>
  [...doc.querySelectorAll('button')].map((button) => button.textContent.trim());

describe('CardDeck', () => {
  it('is a section labelled by the heading it is given', async () => {
    const doc = await render();
    const section = doc.querySelector('section[data-deck]');
    const heading = section?.querySelector('h2');
    expect(heading?.textContent).toBe('Boats I built');
    expect(heading?.id).toBe('boats-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('boats-heading');
  });

  // Safari drops the list role from a list with no bullets.
  it('holds what it is given in a list that stays a list', async () => {
    const doc = await render();
    const list = doc.querySelector('ul[data-deck-cards]');
    expect(list?.getAttribute('role')).toBe('list');
    expect(list?.querySelectorAll(':scope > [data-card]')).toHaveLength(2);
  });

  it.each([
    ['pictures', false],
    ['text', true],
  ])('lays out a deck of %s cards as a grid, narrower for text: %s', async (cards, narrow) => {
    const doc = await render({ cards });
    const list = doc.querySelector('ul');
    expect([
      list?.classList.contains('card-grid'),
      list?.classList.contains('bare-list'),
      list?.classList.contains('deck-cards'),
      list?.classList.contains('deck-cards--text'),
    ]).toEqual([true, true, true, narrow]);
  });

  it('has Pause, Previous and Next, which submit nothing, and an empty status', async () => {
    const doc = await render();
    expect(buttonNames(doc)).toEqual(['Pause', 'Previous', 'Next']);
    expect(
      [...doc.querySelectorAll('button')].map((button) => button.getAttribute('type')),
    ).toEqual(['button', 'button', 'button']);
    const status = doc.querySelector('p[data-deck-status]');
    expect([status?.getAttribute('role'), status?.textContent]).toEqual(['status', '']);
  });

  it('gives a deck of one card no controls and no status', async () => {
    const doc = await render({ count: 1 });
    expect(doc.querySelector('section h2')).not.toBeNull();
    expect(doc.querySelectorAll('button, [data-deck-controls], [data-deck-status]')).toHaveLength(
      0,
    );
  });

  it('renders nothing for a deck of no cards', async () => {
    const doc = await renderHtml(CardDeck, { ...deck, count: 0 });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });

  // The stylesheet decides whether the controls show, so that their room is kept from the first
  // paint. And the content policy blocks a style attribute.
  it.each([1, 3])('of %i cards hides nothing and sets no style attribute', async (count) => {
    const doc = await render({ count });
    expect(doc.querySelectorAll('[hidden], [style]')).toHaveLength(0);
  });
});
