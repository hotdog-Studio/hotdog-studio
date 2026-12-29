import type { ImageMetadata } from 'astro';
import { caseStudyHref, sourceLabel, type StudyLike } from './case-studies';
import type { Source } from './content-schemas';
import { leadScreenshot } from './products';

/** One side project or write-up: its line of the lists, and what its cartridge shows. */
export type SideProjectItem = {
  name: string;
  description: string;
  href: string;
  /** A side project's `kind`. A case study has none. */
  kind?: string | undefined;
  /** A side project's `tagline`. A case study has none. */
  tagline?: string | undefined;
  stack: readonly string[];
  /** The words of the source badge on the item's own page. */
  badge: string;
  /** A side project's `cover`, or else its lead screenshot; a case study's `cover`. */
  cover?: ImageMetadata | undefined;
  /**
   * True when `cover` is the lead screenshot, which is then cut from its middle and not from its top
   * left corner. A product's screenshot is of an app's window, which starts at that corner. A side
   * project's screenshot is taken to be a photograph of a built thing, whose subject is in its
   * middle: a project whose screenshots are of a window can give a `cover`, cut from the corner.
   */
  coverIsShot: boolean;
};

type StudyEntry = StudyLike & {
  data: {
    summary: string;
    source: Source;
    stack: readonly string[];
    cover?: ImageMetadata | undefined;
  };
};

type ProjectEntry = {
  id: string;
  data: {
    name: string;
    summary: string;
    order: number;
    kind: string;
    tagline: string;
    stack: readonly string[];
    repo?: string | undefined;
    licence?: string | undefined;
    cover?: ImageMetadata | undefined;
    screenshots?: readonly { src: ImageMetadata }[] | undefined;
  };
};

/**
 * The path of a side project's page. Case studies and side projects share the addresses under
 * /side-projects, so one function makes both.
 */
export const sideProjectHref: (id: string) => string = caseStudyHref;

/** An item of the list, and the number that places it. Only a case study can be without one. */
type Placed = { order: number | undefined; item: SideProjectItem };

// By `order`, lowest first, the entries with none after them; ties and the unnumbered by name.
const byPlace = (a: Placed, b: Placed): number => {
  if (a.order !== b.order) {
    if (a.order === undefined) return 1;
    if (b.order === undefined) return -1;
    return a.order - b.order;
  }
  return a.item.name.localeCompare(b.item.name, 'en-GB');
};

/** The case studies and the side projects as one list, each linking to its page. */
export function sideProjectItems(
  studies: readonly StudyEntry[],
  projects: readonly ProjectEntry[],
): SideProjectItem[] {
  return [
    ...studies.map(({ id, data }): Placed => ({
      order: data.order,
      item: {
        name: data.title,
        description: data.summary,
        href: caseStudyHref(id),
        stack: data.stack,
        badge: sourceLabel(data.source),
        cover: data.cover,
        coverIsShot: false,
      },
    })),
    ...projects.map(({ id, data }): Placed => {
      const shot = data.screenshots && leadScreenshot(data.screenshots).src;
      return {
        order: data.order,
        item: {
          name: data.name,
          description: data.summary,
          href: sideProjectHref(id),
          kind: data.kind,
          tagline: data.tagline,
          stack: data.stack,
          badge: sideProjectSourceLabel(data.repo, data.licence),
          cover: data.cover ?? shot,
          coverIsShot: data.cover === undefined && shot !== undefined,
        },
      };
    }),
  ]
    .sort(byPlace)
    .map(({ item }) => item);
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
