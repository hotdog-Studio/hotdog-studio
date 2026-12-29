import { getCollection, type CollectionEntry } from 'astro:content';
import { getVisibleCaseStudies } from './case-study-entries';
import { isVisible } from './drafts';
import { assertNoSlugClash, sideQuestItems, type SideQuestItem } from './side-quests';

/**
 * The side quests this build shows. Drafts are included only under `astro dev`. It stops the
 * build for a slug that a case study has too, a draft of either included.
 */
export async function getVisibleSideQuests(): Promise<CollectionEntry<'sideQuests'>[]> {
  const [studies, quests] = await Promise.all([
    getCollection('caseStudies'),
    getCollection('sideQuests'),
  ]);
  assertNoSlugClash(
    studies.map(({ id }) => id),
    quests.map(({ id }) => id),
  );
  return quests.filter(({ data }) => isVisible(data.draft, import.meta.env.DEV));
}

/** The side-quests list this build shows. */
export async function getSideQuestItems(): Promise<SideQuestItem[]> {
  return sideQuestItems(await getVisibleCaseStudies(), await getVisibleSideQuests());
}
