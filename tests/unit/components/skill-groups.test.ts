import { describe, expect, it } from 'vitest';
import SkillGroups from '../../../src/components/SkillGroups.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const groups = [
  { group: 'Tools', items: ['Hammer', 'Chisel', 'Plane'] },
  { group: 'Woods', items: ['Oak'] },
];
const render = (given: readonly object[] = groups) =>
  renderHtml(SkillGroups, { groups: given, no: 2, of: 4 });

describe('SkillGroups', () => {
  it('is a section labelled by its heading, "Skills"', async () => {
    const doc = await render();
    const section = doc.querySelector('section');
    expect(section?.querySelector('h2')?.textContent).toBe('Skills');
    expect(section?.querySelector('h2')?.id).toBe('skills-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('skills-heading');
  });

  it("names each group as a term, with its skills as the items of a list in the group's description", async () => {
    const doc = await render();
    const rows = [...doc.querySelectorAll('dl > div')];
    expect(
      rows.map((row) => [
        textOf(row.querySelector('dt')),
        [...row.querySelectorAll('dd > ul[role="list"] > li')].map(textOf),
      ]),
    ).toEqual([
      ['Tools', ['Hammer', 'Chisel', 'Plane']],
      ['Woods', ['Oak']],
    ]);
    // The term names the group already.
    expect(doc.querySelector('dd > ul')?.hasAttribute('aria-label')).toBe(false);
  });

  it('renders nothing when there are no groups', async () => {
    const doc = await render([]);
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
