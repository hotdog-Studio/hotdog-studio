import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { toString } from 'mdast-util-to-string';
import { parse } from 'yaml';

export const PROMPT_MARKER = '<!-- prompt:';
export const TODO_MARKER = 'TODO(thomas)';
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const INVALID_FRONTMATTER = 'frontmatter is missing or not valid YAML';

/** What the content rules read from any Markdown file, whichever collection it belongs to. */
export type MarkdownFile = {
  data: Record<string, unknown>;
  h2s: string[];
  hasPromptMarker: boolean;
  /** `TODO(thomas)` appears somewhere in the file, the frontmatter included. */
  hasTodoMarker: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Splits off the frontmatter, or throws, naming the file, when it is missing, invalid or not a
 * mapping. A YAML syntax error keeps the parser's reason, with its line and column, because this
 * check runs before Astro's and would otherwise hide where the mistake is.
 */
function splitFrontmatter(
  file: string,
  source: string,
): { data: Record<string, unknown>; body: string } {
  const match = FRONTMATTER.exec(source);
  if (match === null) throw new Error(`${file}: ${INVALID_FRONTMATTER}`);
  let data: unknown;
  try {
    // The line break stands in for the opening `---`, so the parser counts lines from the top of
    // the file, as Astro's does, not from the first line inside the fence.
    data = parse(`\n${match[1] ?? ''}`);
  } catch (error) {
    const reason = error instanceof Error ? error.message.trimEnd() : String(error);
    throw new Error(`${file}: ${INVALID_FRONTMATTER}: ${reason}`, { cause: error });
  }
  if (!isRecord(data)) throw new Error(`${file}: ${INVALID_FRONTMATTER}`);
  return { data, body: source.slice(match[0].length) };
}

/**
 * Reads the frontmatter, the H2 headings and the two scaffold checks (prompt markers and
 * `TODO(thomas)` placeholders) from one content file.
 *
 * Only the body is parsed as Markdown, so the frontmatter's closing `---` cannot turn the line
 * above it into a setext heading. A real parser also keeps `##` lines inside code fences out.
 */
export function readMarkdownFile(file: string, source: string): MarkdownFile {
  // Windows editors can save a UTF-8 BOM. Node keeps it as U+FEFF, which hides the opening `---`.
  const text = source.replace(/^\uFEFF/, '');
  const { data, body } = splitFrontmatter(file, text);
  const h2s = fromMarkdown(body).children.flatMap((node) =>
    // Smart-quote editors write the apostrophe in a heading such as "What I’d change" as a right
    // single quote.
    node.type === 'heading' && node.depth === 2 ? [toString(node).trim().replaceAll('’', "'")] : [],
  );
  return {
    data,
    h2s,
    hasPromptMarker: body.includes(PROMPT_MARKER),
    // The summary is in the frontmatter, so the whole file is searched, not just the body.
    hasTodoMarker: text.includes(TODO_MARKER),
  };
}

/**
 * The messages a published file earns for scaffolding it still holds: prompt markers, then
 * TODO(thomas).
 */
export function placeholderErrors(entry: {
  file: string;
  hasPromptMarker: boolean;
  hasTodoMarker: boolean;
}): string[] {
  const { file, hasPromptMarker, hasTodoMarker } = entry;
  const errors: string[] = [];
  if (hasPromptMarker) {
    errors.push(
      `${file}: remove the scaffold prompt markers (<!-- prompt: … -->) before publishing`,
    );
  }
  if (hasTodoMarker) {
    errors.push(`${file}: replace the ${TODO_MARKER} placeholders before publishing`);
  }
  return errors;
}

/**
 * The messages one published file with required sections can earn on its own: its H2 message, then
 * those of `placeholderErrors`.
 */
export function scaffoldErrors(
  entry: { file: string; h2s: readonly string[]; hasPromptMarker: boolean; hasTodoMarker: boolean },
  requiredH2s: readonly string[],
): string[] {
  const { file, h2s } = entry;
  const errors: string[] = [];
  if (h2s.length !== requiredH2s.length || h2s.some((h2, i) => h2 !== requiredH2s[i])) {
    const found = h2s.length > 0 ? h2s.join(', ') : 'none';
    errors.push(
      `${file}: H2 sections must be exactly ${requiredH2s.join(', ')} (in that order); found: ${found}`,
    );
  }
  errors.push(...placeholderErrors(entry));
  return errors;
}

const isNotFound = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT';

/**
 * Checks each directory as its own collection, and counts the files it scanned. `parse` reads one
 * file, `check` applies the rules that collection has, and `noun` names a file of it in messages.
 * File names are sorted, so the messages come out in the same order, with the same counts, on every
 * OS. The paths in them use the OS's own separator. Files that fail to parse are reported before
 * the rules.
 *
 * Each directory is its own scanning gate (spec §8.1.2): one with no `.md` files fails even when
 * another has some, and one that does not exist is reported as not found.
 */
export async function scanDirectories<T extends { draft: boolean }>(
  dirs: readonly string[],
  noun: string,
  parse: (file: string, source: string) => T,
  check: (entries: readonly T[]) => string[],
): Promise<{ scanned: number; published: number; errors: string[] }> {
  const errors: string[] = [];
  let scanned = 0;
  let published = 0;

  for (const dir of dirs) {
    let names: string[];
    try {
      names = (await readdir(dir)).filter((name) => name.endsWith('.md')).sort();
    } catch (error) {
      if (!isNotFound(error)) throw error;
      errors.push(`${dir}: directory not found`);
      continue;
    }
    if (names.length === 0) {
      errors.push(`No ${noun} files found in: ${dir}`);
      continue;
    }

    const entries: T[] = [];
    for (const name of names) {
      const file = join(dir, name);
      const source = await readFile(file, 'utf8');
      try {
        entries.push(parse(file, source));
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error));
      }
    }
    scanned += names.length;
    published += entries.filter((entry) => !entry.draft).length;
    errors.push(...check(entries));
  }
  return { scanned, published, errors };
}
