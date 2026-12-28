import { describe, expect, it } from 'vitest';
import CardDeck from '../../../src/components/CardDeck.astro';
import { renderHtml } from '../../support/render';

// Not the home page's values, so a component that hard-codes them can't pass.
const deck = { id: 'boats', heading: 'Boats I built', count: 3 };
const slots = {
  default: '<li data-card>One</li><li data-card>Two</li>',
  backdrops: '<div data-backdrop>Water</div>',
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

  it('has the heading, then the stage and the status', async () => {
    const doc = await render();
    const parts = [...doc.querySelectorAll('section > *')].map((part) => part.className);
    expect(parts).toEqual([
      expect.stringContaining('deck-head'),
      expect.stringContaining('deck-stage'),
      expect.stringContaining('deck-status'),
    ]);
  });

  it('has Previous, Pause and Next, which submit nothing, and an empty status', async () => {
    const doc = await render();
    const buttons = [...doc.querySelectorAll('.deck-controls > button')];
    expect(
      buttons.map((button) => button.getAttribute('aria-label') ?? button.textContent.trim()),
    ).toEqual(['Previous', 'Pause', 'Next']);
    expect(
      buttons.map((button) =>
        ['data-deck-prev', 'data-deck-toggle', 'data-deck-next'].find((name) =>
          button.hasAttribute(name),
        ),
      ),
    ).toEqual(['data-deck-prev', 'data-deck-toggle', 'data-deck-next']);
    expect(buttons.map((button) => button.getAttribute('type'))).toEqual([
      'button',
      'button',
      'button',
    ]);
    const status = doc.querySelector('p[data-deck-status]');
    expect([status?.getAttribute('role'), status?.textContent]).toEqual(['status', '']);
  });

  // The script writes the text, and the stylesheet picks the icon.
  it('names the toggle by a text element of its own, with both icons beside it', async () => {
    const doc = await render();
    const toggle = doc.querySelector('[data-deck-toggle]');
    expect(toggle?.querySelector('[data-deck-toggle-text]')?.textContent).toBe('Pause');
    expect(toggle?.hasAttribute('aria-label')).toBe(false);
    expect([...(toggle?.querySelectorAll('.when-playing, .when-paused') ?? [])]).toHaveLength(2);
    const icons = [...doc.querySelectorAll('.deck-controls svg')];
    expect(icons).toHaveLength(4);
    expect(icons.every((icon) => icon.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('gives a deck of one card no controls and no status', async () => {
    const doc = await render({ count: 1 });
    expect(doc.querySelector('section h2')).not.toBeNull();
    expect(doc.querySelector('.deck-stage ul[data-deck-cards]')).not.toBeNull();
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
