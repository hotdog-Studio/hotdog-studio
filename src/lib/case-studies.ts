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
