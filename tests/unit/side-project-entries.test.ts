import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getVisibleSideProjects } from '../../src/lib/side-project-entries';

// What is in each collection, by its name: Astro reads them from the content folder.
const content = vi.hoisted(() => ({ collections: {} as Record<string, { id: string }[]> }));
vi.mock('astro:content', () => ({
  getCollection: (name: string) => Promise.resolve(content.collections[name]),
}));

const entry = (id: string, draft = false) => ({ id, data: { draft } });

describe('getVisibleSideProjects', () => {
  beforeEach(() => {
    content.collections = {
      caseStudies: [entry('study')],
      sideProjects: [entry('tide'), entry('plant')],
    };
  });

  it('gives the side projects, and none of the case studies', async () => {
    expect((await getVisibleSideProjects()).map(({ id }) => id)).toEqual(['tide', 'plant']);
  });

  it.each([
    ['published', false],
    ['a draft', true],
  ])('refuses a side project at the address of a case study that is %s', async (_, draft) => {
    content.collections.caseStudies?.push(entry('tide', draft));
    await expect(getVisibleSideProjects()).rejects.toThrow('The slug "tide" is in both');
  });
});
