import { describe, expect, it } from 'vitest';
import { isCurrent, NAV_ITEMS } from '../../src/lib/nav';

describe('NAV_ITEMS', () => {
  // The order of the home page: the introduction first, then the products, the side projects and the
  // photos.
  it('reads About, Products, Side projects, Photos', () => {
    expect(NAV_ITEMS.map(({ label, href }) => [label, href])).toEqual([
      ['About', '/about'],
      ['Products', '/products'],
      ['Side projects', '/side-projects'],
      ['Photos', '/photos'],
    ]);
  });
});

describe('isCurrent', () => {
  it.each([
    ['/', '/', true],
    ['/side-projects', '/', false],
    ['/side-projects', '/side-projects', true],
    ['/side-projects/fixture-public', '/side-projects', true],
    ['/side-projects/', '/side-projects', true],
    ['/side-projects-old', '/side-projects', false],
    ['/photos', '/side-projects', false],
    ['/about', '/about', true],
  ])('isCurrent(%j, %j) is %s', (pathname, href, expected) =>
    expect(isCurrent(pathname, href)).toBe(expected),
  );
});
