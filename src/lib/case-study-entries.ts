import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisible } from './drafts';

/** The case studies this build shows. Drafts are included only under `astro dev`. */
export function getVisibleCaseStudies(): Promise<CollectionEntry<'caseStudies'>[]> {
  return getCollection('caseStudies', ({ data }) => isVisible(data.draft, import.meta.env.DEV));
}
