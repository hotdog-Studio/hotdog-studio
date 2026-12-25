import { placeholderErrors, readMarkdownFile, scanDirectories } from './markdown-file';

/** What the collection rules need to know about one case-study file. */
export type ParsedStudy = {
  file: string;
  draft: boolean;
  hasPromptMarker: boolean;
  /** `TODO(thomas)` appears somewhere in the file, the frontmatter included. */
  hasTodoMarker: boolean;
};

/**
 * Reads the draft flag and the two scaffold checks from one case-study file. A study's body has no
 * required sections, so its headings are not read.
 *
 * The type check on the flag belongs to the per-entry Zod schema, so a value that is not exactly
 * `true` is simply not counted here.
 */
export function parseStudy(file: string, source: string): ParsedStudy {
  const { data, hasPromptMarker, hasTodoMarker } = readMarkdownFile(file, source);
  return { file, draft: data['draft'] === true, hasPromptMarker, hasTodoMarker };
}

/**
 * The rules for the case studies of one folder (the About design, §5.1 and §5.4): each published
 * file is checked on its own, and drafts are ignored. Each file's messages come in the order the
 * files are given: its prompt-marker one, then its `TODO(thomas)` one.
 */
export function checkStudies(studies: readonly ParsedStudy[]): string[] {
  return studies.filter((study) => !study.draft).flatMap((study) => placeholderErrors(study));
}

/**
 * Checks each directory of case studies as its own collection, and counts the files it scanned.
 * `src/content/case-studies` and `fixtures/content/case-studies` are separate collections, so each
 * one has to hold a study of its own.
 */
export function checkDirectories(
  dirs: readonly string[],
): Promise<{ scanned: number; published: number; errors: string[] }> {
  return scanDirectories(dirs, 'case-study', parseStudy, checkStudies);
}
