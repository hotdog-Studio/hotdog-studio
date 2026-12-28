import { getCollection, type CollectionEntry } from 'astro:content';
import { getVisibleCaseStudies } from './case-study-entries';
import { isVisible } from './drafts';
import { assertNoSlugClash, sideProjectItems, type SideProjectItem } from './side-projects';

/**
 * The side projects this build shows. Drafts are included only under `astro dev`. It stops the
 * build for a slug that a case study has too, a draft of either included.
 */
export async function getVisibleSideProjects(): Promise<CollectionEntry<'sideProjects'>[]> {
  const [studies, projects] = await Promise.all([
    getCollection('caseStudies'),
    getCollection('sideProjects'),
  ]);
  assertNoSlugClash(
    studies.map(({ id }) => id),
    projects.map(({ id }) => id),
  );
  return projects.filter(({ data }) => isVisible(data.draft, import.meta.env.DEV));
}

/** The side-projects list this build shows. */
export async function getSideProjectItems(): Promise<SideProjectItem[]> {
  return sideProjectItems(await getVisibleCaseStudies(), await getVisibleSideProjects());
}
