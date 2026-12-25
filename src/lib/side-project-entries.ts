import { getCollection } from 'astro:content';
import { getVisibleCaseStudies } from './case-study-entries';
import { sideProjectItems, type SideProjectItem } from './side-projects';

/** The side-projects list this build shows. */
export async function getSideProjectItems(): Promise<SideProjectItem[]> {
  // getCollection promises no order. The loader's positional ids ('000', '001', ...) follow the file.
  const projects = (await getCollection('sideProjects'))
    .toSorted((a, b) => a.id.localeCompare(b.id))
    .map(({ data }) => data);
  return sideProjectItems(await getVisibleCaseStudies(), projects);
}
