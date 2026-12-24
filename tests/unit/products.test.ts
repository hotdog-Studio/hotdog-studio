import { describe, expect, it } from 'vitest';
import {
  leadScreenshot,
  otherProducts,
  productHref,
  productSource,
  productSourceLabel,
  sortProducts,
  type ProductLike,
} from '../../src/lib/products';

const p = (id: string, order: number, name = id): ProductLike => ({ id, data: { name, order } });
const ids = (products: readonly ProductLike[]) => products.map((product) => product.id);

describe('productHref', () => {
  it('links to the product under /products', () => {
    expect(productHref('cli-scroll-menu')).toBe('/products/cli-scroll-menu');
  });
});

describe('sortProducts', () => {
  it('sorts by order, lowest first, whatever the ids and names', () => {
    expect(ids(sortProducts([p('alpha', 3), p('beta', 1), p('gamma', 2)]))).toEqual([
      'beta',
      'gamma',
      'alpha',
    ]);
  });
  it('sorts orders as numbers, negative and zero included', () => {
    expect(ids(sortProducts([p('a', 10), p('b', -1), p('c', 0), p('d', 2)]))).toEqual([
      'b',
      'c',
      'd',
      'a',
    ]);
  });
  it('breaks a tie on order by name, as a British reader would sort it', () => {
    const sorted = sortProducts([p('b', 1, 'Zebra'), p('a', 1, 'apple'), p('c', 1, 'Éclair')]);
    expect(sorted.map((product) => product.data.name)).toEqual(['apple', 'Éclair', 'Zebra']);
  });
  it('returns a new list and leaves the one it was given alone', () => {
    const given = [p('a', 2), p('b', 1)];
    const sorted = sortProducts(given);
    expect(ids(given)).toEqual(['a', 'b']);
    expect(sorted).not.toBe(given);
  });
  it('hands back the entries it was given, with every other field', () => {
    const entry = { ...p('a', 1), body: 'kept' };
    expect(sortProducts([entry])[0]).toBe(entry);
  });
});

describe('otherProducts', () => {
  it('leaves out the product with the given id and keeps the order of the rest', () => {
    expect(ids(otherProducts([p('a', 1), p('b', 2), p('c', 3)], 'b'))).toEqual(['a', 'c']);
  });
  it('matches the id exactly, not part of it', () => {
    expect(ids(otherProducts([p('aim', 1), p('aim-two', 2)], 'aim'))).toEqual(['aim-two']);
  });
  it('gives every product when none has the id, and none when it is the only one', () => {
    expect(ids(otherProducts([p('a', 1)], 'z'))).toEqual(['a']);
    expect(otherProducts([p('a', 1)], 'a')).toEqual([]);
  });
});

describe('productSourceLabel and productSource', () => {
  it('call a product with a repo open source', () => {
    expect(productSourceLabel('https://github.com/example/x')).toBe('Open source');
    expect(productSource('https://github.com/example/x')).toBe('public');
  });
  it('call a product without one private', () => {
    expect(productSourceLabel(undefined)).toBe('Private source');
    expect(productSource(undefined)).toBe('private');
  });
});

describe('leadScreenshot', () => {
  it('is the first screenshot', () => {
    expect(leadScreenshot(['one', 'two'])).toBe('one');
  });
  it('throws on an empty list, which the schema never lets through', () => {
    expect(() => leadScreenshot([])).toThrow('A product has at least one screenshot');
  });
});
