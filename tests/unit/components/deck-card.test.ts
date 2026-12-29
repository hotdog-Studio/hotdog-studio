import { describe, expect, it } from 'vitest';
import DeckCard from '../../../src/components/DeckCard.astro';
import { renderHtml } from '../../support/render';

const render = (index: number, count: number) =>
  renderHtml(DeckCard, { index, count }, { default: '<article>A card</article>' });

describe('DeckCard', () => {
  it.each([
    [1, ['0']],
    [2, ['0', '1']],
    [4, ['0', '1', '2', '-1']],
    [7, ['0', '1', '2', 'out', 'out', '-2', '-1']],
  ])(
    'in a deck of %i, is sent where it sits while the first is in front',
    async (count, expected) => {
      const positions = [];
      for (let index = 0; index < count; index += 1) {
        const doc = await render(index, count);
        positions.push(doc.querySelector('li[data-deck-card]')?.getAttribute('data-pos'));
      }
      expect(positions).toEqual(expected);
    },
  );

  // Nothing may take a card away from a keyboard or a screen reader, and the content policy blocks a
  // style attribute.
  it('is a list item round what it is given, with nothing hidden and no style attribute', async () => {
    const doc = await render(3, 7);
    expect(doc.querySelectorAll('li.deck-card > article')).toHaveLength(1);
    expect(doc.querySelectorAll('[hidden], [inert], [aria-hidden], [style]')).toHaveLength(0);
  });

  it('says that it is a card a cartridge can be sent from', async () => {
    const doc = await render(0, 3);
    expect(doc.querySelector('li')?.hasAttribute('data-plug-card')).toBe(true);
  });
});
