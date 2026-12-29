import { describe, expect, it } from 'vitest';
import SideProjectDetail from '../../../src/components/SideProjectDetail.astro';
import { fakeShot } from '../../support/product-shots';
import { renderHtml, textOf } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const REPO = 'https://github.com/example/tide-tracker';
const bare = {
  name: 'Tide Tracker',
  tagline: 'Tide tables in your terminal.',
  summary: 'A command-line tide table for the east coast.',
  kind: 'Command-line tool',
  stack: ['Go'],
  order: 1,
  draft: false,
};
const full = {
  ...bare,
  repo: REPO,
  licence: 'EUPL-1.2',
  screenshots: [{ src: fakeShot('tide', 1600, 1000), alt: 'The tide table for Whitby.' }],
};
const OWN = '/side-projects/tide-tracker';
const entry = (name: string, slug: string) => ({
  name,
  href: `/side-projects/${slug}`,
  badge: 'Private source',
  coverIsShot: false,
});
// The whole list, with the page's own entry between the two others.
const list = [
  entry('Plant Pal', 'plant-pal'),
  entry('Tide Tracker', 'tide-tracker'),
  entry('A study', 'a-study'),
];
const render = (data: object, entries: readonly object[] = list) =>
  renderHtml(SideProjectDetail, { data, entries, own: OWN }, { default: '<p>The body.</p>' });
// What is seen of the column: the screenshots bring their viewer with them, closed, and it and the
// list of others a script each.
const parts = (doc: Document) =>
  [...doc.querySelectorAll('.detail-column > :not(script, dialog)')].map(
    (part) => part.getAttribute('aria-label') ?? textOf(part.querySelector('h2')) ?? part.localName,
  );

describe('SideProjectDetail', () => {
  it('has the parts of a product page, in the order of one', async () => {
    const doc = await render(full);
    expect(parts(doc)).toEqual([
      'header',
      'Screenshots',
      'article',
      'Source',
      'More side projects',
    ]);
    expect(textOf(doc.querySelector('article.prose'))).toBe('The body.');
  });

  it('has no screenshots section, and no empty one, when the project has no screenshot', async () => {
    const doc = await render(bare);
    expect(parts(doc)).toEqual(['header', 'article', 'Source', 'More side projects']);
    expect(doc.querySelectorAll('img')).toHaveLength(0);
  });

  it.each([
    [
      REPO,
      'EUPL-1.2',
      'Open source',
      'Open source under the EUPL-1.2 licence. View the repository',
    ],
    [REPO, undefined, 'Public source', 'View the repository'],
    [
      undefined,
      undefined,
      'Private source',
      'Source is private. Happy to walk through it in interview.',
    ],
  ])(
    'with repo=%s and licence=%s badges the project %s and says so below',
    async (repo, licence, badge, block) => {
      const doc = await render({ ...bare, repo, licence });
      expect(textOf(doc.querySelector('header .source-badge'))).toBe(badge);
      expect(textOf(doc.querySelector('section[aria-label="Source"]'))).toBe(block);
    },
  );

  it('ends with the other side projects, each linking to its page', async () => {
    const doc = await render(bare);
    const more = doc.querySelector('section[aria-labelledby="more-side-projects-heading"]');
    expect(textOf(more?.querySelector('h2'))).toBe('More side projects');
    expect(
      [...(more?.querySelectorAll('a') ?? [])].map((a) => [textOf(a), a.getAttribute('href')]),
    ).toEqual([
      ['Plant Pal', '/side-projects/plant-pal'],
      ['A study', '/side-projects/a-study'],
    ]);
    // Cartridges, with the code mark, each in the colour of its place in the whole list.
    expect(
      [...(more?.querySelectorAll('.cart') ?? [])].map((cart) => [
        cart.getAttribute('data-hue'),
        cart.querySelector('.cart-emblem')?.getAttribute('data-emblem'),
      ]),
    ).toEqual([
      ['1', 'code'],
      ['3', 'code'],
    ]);
  });

  it('has no list of others when there is no other side project', async () => {
    const doc = await render(bare, [entry('Tide Tracker', 'tide-tracker')]);
    expect(parts(doc)).toEqual(['header', 'article', 'Source']);
  });
});
