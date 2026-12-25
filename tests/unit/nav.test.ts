import { describe, expect, it } from 'vitest';
import { isCurrent } from '../../src/lib/nav';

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
