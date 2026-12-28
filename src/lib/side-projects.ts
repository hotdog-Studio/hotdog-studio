import { caseStudyHref, sortCaseStudies, type StudyLike } from './case-studies';
import { sortProducts } from './products';

/** One line of the side-projects list. */
export type SideProjectItem = { name: string; description: string; href: string };

/**
 * The path of a side project's page. Case studies and side projects share the addresses under
 * /side-projects, so one function makes both.
 */
export const sideProjectHref: (id: string) => string = caseStudyHref;

/** By `order`, lowest first, with ties by name: the order of a list of products too. */
const sortSideProjects = sortProducts;

/** The case studies, sorted, then the side projects, sorted, each linking to its page. */
export function sideProjectItems(
  studies: readonly (StudyLike & { data: { summary: string } })[],
  projects: readonly { id: string; data: { name: string; summary: string; order: number } }[],
): SideProjectItem[] {
  return [
    ...sortCaseStudies(studies).map(({ id, data }) => ({
      name: data.title,
      description: data.summary,
      href: caseStudyHref(id),
    })),
    ...sortSideProjects(projects).map(({ id, data }) => ({
      name: data.name,
      description: data.summary,
      href: sideProjectHref(id),
    })),
  ];
}

/** Every entry of the list but the one whose page this is, in the order given. */
export function otherSideProjects(
  items: readonly SideProjectItem[],
  id: string,
): SideProjectItem[] {
  return items.filter((item) => item.href !== sideProjectHref(id));
}

/**
 * Throws when a case study and a side project have one slug. Both would be the page at that address,
 * and only one of them would be built.
 */
export function assertNoSlugClash(
  studyIds: readonly string[],
  projectIds: readonly string[],
): void {
  const clash = projectIds.find((id) => studyIds.includes(id));
  if (clash !== undefined) {
    throw new Error(
      `The slug "${clash}" is in both case-studies and side-projects. Rename one of the two files: each would be the page ${sideProjectHref(clash)}`,
    );
  }
}

/**
 * The text that says whether a side project's source can be read, and on what terms. Unlike a
 * product, a side project may have a repository with no licence: it can be read, and is not open.
 */
export function sideProjectSourceLabel(
  repo: string | undefined,
  licence: string | undefined,
): 'Open source' | 'Public source' | 'Private source' {
  if (repo === undefined) return 'Private source';
  return licence === undefined ? 'Public source' : 'Open source';
}
