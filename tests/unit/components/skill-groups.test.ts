import { describe, expect, it } from 'vitest';
import SkillGroups from '../../../src/components/SkillGroups.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const groups = [
  { group: 'Tools', items: ['Hammer', 'Chisel', 'Plane'] },
  { group: 'Woods', items: ['Oak'] },
];

describe('SkillGroups', () => {
  it('is a section labelled by its heading, "Skills"', async () => {
    const doc = await renderHtml(SkillGroups, { groups });
    const section = doc.querySelector('section');
    expect(section?.querySelector('h2')?.textContent).toBe('Skills');
    expect(section?.querySelector('h2')?.id).toBe('skills-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('skills-heading');
  });

  it('names each group as a term, with its items on one comma-separated line', async () => {
    const doc = await renderHtml(SkillGroups, { groups });
    const rows = [...doc.querySelectorAll('dl > div')];
    expect(
      rows.map((row) => [
        row.querySelector('dt')?.textContent?.trim(),
        row.querySelector('dd')?.textContent?.trim(),
      ]),
    ).toEqual([
      ['Tools', 'Hammer, Chisel, Plane'],
      ['Woods', 'Oak'],
    ]);
  });

  it('renders nothing when there are no groups', async () => {
    const doc = await renderHtml(SkillGroups, { groups: [] });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
