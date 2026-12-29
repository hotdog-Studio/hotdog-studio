import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getVisibleSideQuests } from '../../src/lib/side-quest-entries';

// What is in each collection, by its name: Astro reads them from the content folder.
const content = vi.hoisted(() => ({ collections: {} as Record<string, { id: string }[]> }));
vi.mock('astro:content', () => ({
  getCollection: (name: string) => Promise.resolve(content.collections[name]),
}));

const entry = (id: string, draft = false) => ({ id, data: { draft } });

describe('getVisibleSideQuests', () => {
  beforeEach(() => {
    content.collections = {
      caseStudies: [entry('study')],
      sideQuests: [entry('tide'), entry('plant')],
    };
  });

  it('gives the side quests, and none of the case studies', async () => {
    expect((await getVisibleSideQuests()).map(({ id }) => id)).toEqual(['tide', 'plant']);
  });

  it.each([
    ['published', false],
    ['a draft', true],
  ])('refuses a side quest at the address of a case study that is %s', async (_, draft) => {
    content.collections.caseStudies?.push(entry('tide', draft));
    await expect(getVisibleSideQuests()).rejects.toThrow('The slug "tide" is in both');
  });
});
