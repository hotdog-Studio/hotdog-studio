import type { ImageMetadata } from 'astro';
import { caseStudyHref, sourceLabel, type StudyLike } from './case-studies';
import type { Source } from './content-schemas';
import { leadScreenshot } from './projects';

/** One side quest or write-up: its line of the lists, and what its cartridge shows. */
export type SideQuestItem = {
  name: string;
  description: string;
  href: string;
  /** A side quest's `kind`. A case study has none. */
  kind?: string | undefined;
  /** A side quest's `tagline`. A case study has none. */
  tagline?: string | undefined;
  stack: readonly string[];
  /** The words of the source badge on the item's own page. */
  badge: string;
  /** A side quest's `cover`, or else its lead screenshot; a case study's `cover`. */
  cover?: ImageMetadata | undefined;
  /**
   * True when `cover` is the lead screenshot, which is then cut from its middle and not from its top
   * left corner. A project's screenshot is of an app's window, which starts at that corner. A side
   * quest's screenshot is taken to be a photograph of a built thing, whose subject is in its
   * middle: a side quest whose screenshots are of a window can give a `cover`, cut from the corner.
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

type QuestEntry = {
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
 * The path of a side quest's page. Case studies and side quests share the addresses under
 * /side-quests, so one function makes both.
 */
export const sideQuestHref: (id: string) => string = caseStudyHref;

/** An item of the list, and the number that places it. Only a case study can be without one. */
type Placed = { order: number | undefined; item: SideQuestItem };

// By `order`, lowest first, the entries with none after them; ties and the unnumbered by name.
const byPlace = (a: Placed, b: Placed): number => {
  if (a.order !== b.order) {
    if (a.order === undefined) return 1;
    if (b.order === undefined) return -1;
    return a.order - b.order;
  }
  return a.item.name.localeCompare(b.item.name, 'en-GB');
};

/** The case studies and the side quests as one list, each linking to its page. */
export function sideQuestItems(
  studies: readonly StudyEntry[],
  quests: readonly QuestEntry[],
): SideQuestItem[] {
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
    ...quests.map(({ id, data }): Placed => {
      const shot = data.screenshots && leadScreenshot(data.screenshots).src;
      return {
        order: data.order,
        item: {
          name: data.name,
          description: data.summary,
          href: sideQuestHref(id),
          kind: data.kind,
          tagline: data.tagline,
          stack: data.stack,
          badge: sideQuestSourceLabel(data.repo, data.licence),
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
 * Throws when a case study and a side quest have one slug. Both would be the page at that address,
 * and only one of them would be built.
 */
export function assertNoSlugClash(studyIds: readonly string[], questIds: readonly string[]): void {
  const clash = questIds.find((id) => studyIds.includes(id));
  if (clash !== undefined) {
    throw new Error(
      `The slug "${clash}" is in both case-studies and side-quests. Rename one of the two files: each would be the page ${sideQuestHref(clash)}`,
    );
  }
}

/**
 * The text that says whether a side quest's source can be read, and on what terms. Unlike a
 * project, a side quest may have a repository with no licence: it can be read, and is not open.
 */
export function sideQuestSourceLabel(
  repo: string | undefined,
  licence: string | undefined,
): 'Open source' | 'Public source' | 'Private source' {
  if (repo === undefined) return 'Private source';
  return licence === undefined ? 'Public source' : 'Open source';
}
