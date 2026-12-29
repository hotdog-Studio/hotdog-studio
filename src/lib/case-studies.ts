import type { Source } from './content-schemas';

/**
 * What the side-projects list (side-projects.ts) reads from a case study. A
 * `CollectionEntry<'caseStudies'>` fits.
 */
export type StudyLike = {
  id: string;
  data: {
    title: string;
    order?: number | undefined;
  };
};

const SOURCE_LABELS = {
  public: 'Public source',
  sanitized: 'Public edition',
  private: 'Private source',
} as const satisfies Record<Source, string>;

/** The badge text for how a case study relates to its source code. */
export function sourceLabel(source: Source): 'Public source' | 'Public edition' | 'Private source' {
  return SOURCE_LABELS[source];
}

/** The path of a case study's page. */
export function caseStudyHref(id: string): string {
  return `/side-projects/${id}`;
}
