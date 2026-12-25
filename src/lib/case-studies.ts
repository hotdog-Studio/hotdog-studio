import type { Source } from './content-schemas';

/**
 * What these helpers read from a case study. A `CollectionEntry<'caseStudies'>` fits, and the
 * generic helpers hand back the entry type they were given, so a page keeps every other field.
 */
export type StudyLike = {
  id: string;
  data: {
    title: string;
    order?: number | undefined;
  };
};

/** Ascending, with a missing number after every present one. */
function compareMissingLast(a: number | undefined, b: number | undefined): number {
  if (a === b) return 0;
  if (a === undefined) return 1;
  if (b === undefined) return -1;
  return a - b;
}

const byTitle = (a: StudyLike, b: StudyLike): number =>
  a.data.title.localeCompare(b.data.title, 'en-GB');

// The title breaks ties and orders the studies with no number.
const byOrder = (a: StudyLike, b: StudyLike): number =>
  compareMissingLast(a.data.order, b.data.order) || byTitle(a, b);

/**
 * By `order`, lowest first; the studies with none after them; ties and the unnumbered by title
 * (en-GB).
 */
export function sortCaseStudies<T extends StudyLike>(studies: readonly T[]): T[] {
  return studies.toSorted(byOrder);
}

const SOURCE_LABELS = {
  public: 'Public',
  sanitized: 'Public edition',
  private: 'Private',
} as const satisfies Record<Source, string>;

/** The badge text for how a case study relates to its source code. */
export function sourceLabel(source: Source): 'Public' | 'Public edition' | 'Private' {
  return SOURCE_LABELS[source];
}

/** The path of a case study's page. */
export function caseStudyHref(id: string): string {
  return `/side-projects/${id}`;
}
