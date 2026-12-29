import { readMarkdownFile, scaffoldErrors, scanDirectories } from './markdown-file';

/** The H2 sections every published project page has, in this order. */
export const PROJECT_H2S = ['What it does', "How it's built", "How it's tested"] as const;

/** What the collection rules need to know about one project file. */
export type ParsedProject = {
  file: string;
  draft: boolean;
  order: number | undefined;
  h2s: string[];
  hasPromptMarker: boolean;
  /** `TODO(thomas)` appears somewhere in the file, the frontmatter included. */
  hasTodoMarker: boolean;
};

/**
 * Reads the flags, the H2 headings and the two scaffold checks from one project file.
 *
 * The type checks on the flags belong to the per-entry Zod schema, so a value that is not
 * exactly `true` (or a number, for `order`) is simply not counted here.
 */
export function parseProject(file: string, source: string): ParsedProject {
  const { data, h2s, hasPromptMarker, hasTodoMarker } = readMarkdownFile(file, source);
  const order = data['order'];
  return {
    file,
    draft: data['draft'] === true,
    order: typeof order === 'number' ? order : undefined,
    h2s,
    hasPromptMarker,
    hasTodoMarker,
  };
}

const fileList = (projects: readonly ParsedProject[]) => projects.map((p) => p.file).join(', ');

/** What a file of the collection is called in a message. Side quests follow the same rules. */
export type PageNoun = 'project' | 'side quest';

/**
 * The rules that span one collection of projects, or of side quests. Drafts are ignored. Shared
 * orders come first, then each file's messages: its H2 message, then its prompt-marker one, then
 * its `TODO(thomas)` one.
 */
export function checkProjects(
  projects: readonly ParsedProject[],
  noun: PageNoun = 'project',
): string[] {
  const published = projects.filter((project) => !project.draft);
  const errors: string[] = [];

  const byOrder = new Map<number, ParsedProject[]>();
  for (const project of published) {
    if (project.order === undefined) continue;
    byOrder.set(project.order, [...(byOrder.get(project.order) ?? []), project]);
  }
  for (const [order, sharing] of [...byOrder].sort(([a], [b]) => a - b)) {
    if (sharing.length > 1) {
      errors.push(
        `order ${order} is used by more than one published ${noun}: ${fileList(sharing)}`,
      );
    }
  }

  for (const project of published) errors.push(...scaffoldErrors(project, PROJECT_H2S));
  return errors;
}

/**
 * Checks each directory of projects, or of side quests, as its own collection, and counts the
 * files it scanned.
 */
export function checkProjectDirectories(
  dirs: readonly string[],
  noun: PageNoun = 'project',
): Promise<{ scanned: number; published: number; errors: string[] }> {
  return scanDirectories(dirs, noun, parseProject, (entries) => checkProjects(entries, noun));
}
