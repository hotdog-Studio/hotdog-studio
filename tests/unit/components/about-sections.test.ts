import { describe, expect, it } from 'vitest';
import AboutSections from '../../../src/components/AboutSections.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const props = {
  history: [{ employer: 'Harbour Authority', title: 'Tester', period: '2015 to 2021' }],
  skills: [{ group: 'Tools', items: ['Hammer'] }],
  qualifications: [{ title: 'BSc Tides', issuer: 'Harbour College', period: '2014' }],
  email: 'alex@example.com',
  links: { github: 'https://example.com/code', linkedin: 'https://example.com/in' },
};
const render = (changes: Record<string, unknown> = {}) =>
  renderHtml(AboutSections, { ...props, ...changes });
const rows = (doc: Document) =>
  [...doc.querySelectorAll('section')].map((section) => [
    textOf(section.querySelector('.shelf-no')),
    textOf(section.querySelector('h2')),
  ]);

describe("the About page's rows", () => {
  it('numbers its four sections in their order', async () => {
    expect(rows(await render())).toEqual([
      ['01 / 04', 'Work history'],
      ['02 / 04', 'Skills'],
      ['03 / 04', 'Education and certificates'],
      ['04 / 04', 'CV and contact'],
    ]);
  });

  it.each([
    ['history', ['Skills', 'Education and certificates', 'CV and contact']],
    ['skills', ['Work history', 'Education and certificates', 'CV and contact']],
    ['qualifications', ['Work history', 'Skills', 'CV and contact']],
  ])('leaves out an empty %s and counts the sections that are there', async (empty, headings) => {
    expect(rows(await render({ [empty]: [] }))).toEqual(
      headings.map((heading, index) => [`0${index + 1} / 03`, heading]),
    );
  });

  it('is the CV and contact row alone where there is nothing else to show', async () => {
    const doc = await render({ history: [], skills: [], qualifications: [] });
    expect(rows(doc)).toEqual([['01 / 01', 'CV and contact']]);
  });

  it('heads each row with a title line that has no light, and puts its matter on a panel under it', async () => {
    const doc = await render();
    const sections = [...doc.querySelectorAll('section')];
    expect(sections).toHaveLength(4);
    for (const section of sections) {
      const [line, panel, ...more] = [...section.children];
      expect(line?.getAttribute('class')).toBe('shelf-line');
      expect(line?.querySelector('h2')?.id).toBe(section.getAttribute('aria-labelledby'));
      expect(line?.querySelector('.shelf-led')).toBeNull();
      expect(panel?.classList.contains('about-panel')).toBe(true);
      expect(more).toHaveLength(0);
    }
  });

  // The rows look like shelves and are none: nothing here is for the engine to move.
  it('marks no row as a shelf of a page that moves', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('[data-shelf], [data-shelves]')).toHaveLength(0);
  });
});
