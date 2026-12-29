import { describe, expect, it } from 'vitest';
import { cartHue, rowId, withHues } from '../../src/lib/cartridge';

describe('cartHue', () => {
  it.each([
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 1],
    [6, 2],
    [14, 5],
  ])('gives the item at place %i the colour %i: five, then round again', (index, hue) => {
    expect(cartHue(index)).toBe(hue);
  });

  // A search that finds nothing gives -1, which must not pass for a colour.
  it.each([-1, -5, 0.5, 4.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'throws for %s, which is no place in a list',
    (index) => {
      expect(() => cartHue(index)).toThrow(/place in a list/);
    },
  );
});

describe('withHues', () => {
  it('gives each item the colour of its place, in the order given', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    expect(withHues(items).map(({ item, hue }) => `${item}${hue}`)).toEqual([
      'a1',
      'b2',
      'c3',
      'd4',
      'e5',
      'f1',
      'g2',
    ]);
  });

  it('keeps each colour with its item when one is left out afterwards', () => {
    const kept = withHues(['a', 'b', 'c']).filter(({ item }) => item !== 'a');
    expect(kept).toEqual([
      { item: 'b', hue: 2 },
      { item: 'c', hue: 3 },
    ]);
  });

  it('gives nothing for an empty list', () => {
    expect(withHues([])).toEqual([]);
  });
});

describe('rowId', () => {
  it.each([
    ['/products/aim', 'row-aim'],
    ['/side-projects/import-photos', 'row-import-photos'],
    ['/photos/towpath-in-december', 'row-towpath-in-december'],
  ])('names the shelf of %s by its slug: %s', (href, id) => {
    expect(rowId(href)).toBe(id);
  });
});
