import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisible } from './drafts';
import { sortProjects } from './projects';

/** The projects this build shows, in page order. Drafts are included only under `astro dev`. */
export async function getVisibleProjects(): Promise<CollectionEntry<'projects'>[]> {
  const projects = await getCollection('projects', ({ data }) =>
    isVisible(data.draft, import.meta.env.DEV),
  );
  return sortProjects(projects);
}
