import { describe, expect, it } from 'vitest';
import { isCurrent, NAV_ITEMS } from '../../src/lib/nav';

describe('NAV_ITEMS', () => {
  // The order of the home page: the introduction first, then the projects, the side quests and the
  // photos.
  it('reads About, Projects, Side quests, Photos', () => {
    expect(NAV_ITEMS.map(({ label, href }) => [label, href])).toEqual([
      ['About', '/about'],
      ['Projects', '/projects'],
      ['Side quests', '/side-quests'],
      ['Photos', '/photos'],
    ]);
  });
});

describe('isCurrent', () => {
  it.each([
    ['/', '/', true],
    ['/side-quests', '/', false],
    ['/side-quests', '/side-quests', true],
    ['/side-quests/fixture-public', '/side-quests', true],
    ['/side-quests/', '/side-quests', true],
    ['/side-quests-old', '/side-quests', false],
    ['/photos', '/side-quests', false],
    ['/about', '/about', true],
  ])('isCurrent(%j, %j) is %s', (pathname, href, expected) =>
    expect(isCurrent(pathname, href)).toBe(expected),
  );
});
