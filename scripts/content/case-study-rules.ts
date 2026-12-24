import { MAX_FEATURED } from '../../src/lib/work';
import { readMarkdownFile, scaffoldErrors, scanDirectories } from './markdown-file';

/** The H2 sections every published case study has, in this order (spec §4.4). */
export const REQUIRED_H2S = [
  'Context',
  'Problem',
  'Test strategy',
  'Stack',
  'Results',
  "What I'd change",
] as const;

/** What the collection rules need to know about one case-study file. */
export type ParsedStudy = {
  file: string;
  draft: boolean;
  featured: boolean;
  featuredOrder: number | undefined;
  h2s: string[];
  hasPromptMarker: boolean;
  /** `TODO(thomas)` appears somewhere in the file, the frontmatter included. */
  hasTodoMarker: boolean;
};

/**
 * Reads the flags, the H2 headings and the two scaffold checks from one case-study file.
 *
 * The type checks on the flags belong to the per-entry Zod schema, so a value that is not
 * exactly `true` (or a number, for `featuredOrder`) is simply not counted here.
 */
export function parseStudy(file: string, source: string): ParsedStudy {
  const { data, h2s, hasPromptMarker, hasTodoMarker } = readMarkdownFile(file, source);
  const featuredOrder = data['featuredOrder'];
  return {
    file,
    draft: data['draft'] === true,
    featured: data['featured'] === true,
    featuredOrder: typeof featuredOrder === 'number' ? featuredOrder : undefined,
    h2s,
    hasPromptMarker,
    hasTodoMarker,
  };
}

const fileList = (studies: readonly ParsedStudy[]) => studies.map((s) => s.file).join(', ');

/**
 * The rules that span one collection of case studies (spec §5.2). Drafts are ignored.
 * Collection-level messages come first, then each file's: its H2 message, then its prompt-marker
 * one, then its `TODO(thomas)` one.
 */
export function checkStudies(studies: readonly ParsedStudy[]): string[] {
  const published = studies.filter((study) => !study.draft);
  const featured = published.filter((study) => study.featured);
  const errors: string[] = [];

  if (featured.length > MAX_FEATURED) {
    errors.push(
      `More than ${MAX_FEATURED} published case studies are featured: ${fileList(featured)}`,
    );
  }

  // featuredOrder ranks the featured studies, so a study that is not featured does not compete.
  const byOrder = new Map<number, ParsedStudy[]>();
  for (const study of featured) {
    if (study.featuredOrder === undefined) continue;
    byOrder.set(study.featuredOrder, [...(byOrder.get(study.featuredOrder) ?? []), study]);
  }
  for (const [order, sharing] of [...byOrder].sort(([a], [b]) => a - b)) {
    if (sharing.length > 1) {
      errors.push(
        `featuredOrder ${order} is used by more than one published case study: ${fileList(sharing)}`,
      );
    }
  }

  for (const study of published) errors.push(...scaffoldErrors(study, REQUIRED_H2S));
  return errors;
}

/**
 * Checks each directory of case studies as its own collection, and counts the files it scanned.
 * `src/content/work` and `fixtures/content/work` are separate collections, so pooling them would
 * add the real featured studies to the fixtures'.
 */
export function checkDirectories(
  dirs: readonly string[],
): Promise<{ scanned: number; published: number; errors: string[] }> {
  return scanDirectories(dirs, 'case-study', parseStudy, checkStudies);
}
