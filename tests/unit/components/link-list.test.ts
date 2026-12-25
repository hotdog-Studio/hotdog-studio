import { describe, expect, it } from 'vitest';
import LinkList from '../../../src/components/LinkList.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const items = [
  {
    name: 'Tide Tracker',
    description: 'A command-line tide table for the east coast.',
    href: 'https://github.com/example/tide-tracker',
  },
  {
    name: 'Plant Pal',
    description: 'Reminds you to water the ferns.',
    href: '/side-projects/plant-pal',
  },
];

describe('LinkList', () => {
  it('links each name to its address and gives its description, in the order given', async () => {
    const doc = await renderHtml(LinkList, { items });
    const rows = [...doc.querySelectorAll('ul > li')];
    expect(
      rows.map((row) => [
        row.querySelector('a')?.textContent,
        row.querySelector('a')?.getAttribute('href'),
        row.querySelector('p')?.textContent,
      ]),
    ).toEqual([
      [
        'Tide Tracker',
        'https://github.com/example/tide-tracker',
        'A command-line tide table for the east coast.',
      ],
      ['Plant Pal', '/side-projects/plant-pal', 'Reminds you to water the ferns.'],
    ]);
  });

  it('is a list alone: no section and no heading of its own', async () => {
    const doc = await renderHtml(LinkList, { items });
    expect(doc.querySelector('section, h1, h2, h3')).toBeNull();
    expect(doc.querySelectorAll('ul')).toHaveLength(1);
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list a list', async () => {
    const doc = await renderHtml(LinkList, { items });
    expect(doc.querySelector('ul')?.getAttribute('role')).toBe('list');
  });

  it('renders nothing when there are no items', async () => {
    const doc = await renderHtml(LinkList, { items: [] });
    expect(doc.body.textContent.trim()).toBe('');
    expect(doc.querySelector('ul')).toBeNull();
  });
});
