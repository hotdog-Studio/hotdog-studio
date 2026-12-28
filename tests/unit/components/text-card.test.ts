import { describe, expect, it } from 'vitest';
import TextCard from '../../../src/components/TextCard.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const card = {
  href: '/side-projects/tide-tracker',
  name: 'Tide Tracker',
  summary: 'A command-line tide table for the east coast.',
};

describe('TextCard', () => {
  it('is a link card with one link, in its h3, named by the thing it leads to', async () => {
    const doc = await renderHtml(TextCard, card);
    const article = doc.querySelector('article');
    expect(['card', 'link-card', 'panel'].every((name) => article?.classList.contains(name))).toBe(
      true,
    );
    const links = [...doc.querySelectorAll('a')];
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Tide Tracker', '/side-projects/tide-tracker'],
    ]);
    expect(doc.querySelectorAll('article > h3.title > a')).toHaveLength(1);
  });

  it('shows the summary it is given, and no picture', async () => {
    const doc = await renderHtml(TextCard, card);
    expect(doc.querySelector('article > p.summary')?.textContent).toBe(
      'A command-line tide table for the east coast.',
    );
    expect(doc.querySelector('img, picture')).toBeNull();
  });

  it('hides nothing and writes no style attribute', async () => {
    const doc = await renderHtml(TextCard, card);
    expect(doc.querySelectorAll('[hidden], [style]')).toHaveLength(0);
  });
});
