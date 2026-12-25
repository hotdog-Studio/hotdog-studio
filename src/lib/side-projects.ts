import { caseStudyHref, sortCaseStudies, type StudyLike } from './case-studies';

/** One line of the side-projects list. */
export type SideProjectItem = { name: string; description: string; href: string };

/** The case studies, sorted, each linking to its page; then the projects as given, each linking to its repo. */
export function sideProjectItems(
  studies: readonly (StudyLike & { data: { summary: string } })[],
  projects: readonly { name: string; description: string; repo: string }[],
): SideProjectItem[] {
  return [
    ...sortCaseStudies(studies).map(({ id, data }) => ({
      name: data.title,
      description: data.summary,
      href: caseStudyHref(id),
    })),
    ...projects.map(({ name, description, repo }) => ({ name, description, href: repo })),
  ];
}
