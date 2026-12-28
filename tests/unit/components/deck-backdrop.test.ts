import { describe, expect, it } from 'vitest';
import DeckBackdrop from '../../../src/components/DeckBackdrop.astro';
import { renderHtml } from '../../support/render';

const render = (index: number, count: number) =>
  renderHtml(DeckBackdrop, { index, count }, { default: '<img alt="">' });

describe('DeckBackdrop', () => {
  // As DeckCard.astro places its card, so that a backdrop starts where its card does.
  it.each([
    [1, ['0']],
    [3, ['0', '1', '-1']],
    [7, ['0', '1', '2', 'out', 'out', '-2', '-1']],
  ])('in a deck of %i, is sent where its card is', async (count, expected) => {
    const positions = [];
    for (let index = 0; index < count; index += 1) {
      const doc = await render(index, count);
      positions.push(doc.querySelector('div.deck-backdrop')?.getAttribute('data-pos'));
    }
    expect(positions).toEqual(expected);
  });

  it('holds what it is given, with nothing hidden and no style attribute', async () => {
    const doc = await render(0, 3);
    expect(doc.querySelectorAll('div.deck-backdrop > img')).toHaveLength(1);
    expect(doc.querySelectorAll('[hidden], [style]')).toHaveLength(0);
  });
});
