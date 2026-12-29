import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  PROJECT_H2S,
  checkProjectDirectories,
  checkProjects,
  parseProject,
} from '../../scripts/content/project-rules';

const sections = (titles: readonly string[]) => titles.map((h) => `## ${h}\n\nText.\n`).join('\n');
const SECTIONS = sections(PROJECT_H2S);
const md = (front: string, body = SECTIONS) => `---\n${front}\n---\n\n${body}`;
const parsed = (file: string, front: string, body?: string) => parseProject(file, md(front, body));
const ordered = (file: string, order: number) => parsed(file, `name: ${file}\norder: ${order}`);

const H2_RULE = `H2 sections must be exactly What it does, How it's built, How it's tested (in that order)`;
const PROMPT_MARKER_RULE =
  'remove the scaffold prompt markers (<!-- prompt: … -->) before publishing';
const TODO_RULE = 'replace the TODO(thomas) placeholders before publishing';

describe('PROJECT_H2S', () => {
  it('names the three sections, in order', () => {
    expect(PROJECT_H2S).toEqual(['What it does', "How it's built", "How it's tested"]);
  });
});

describe('parseProject', () => {
  it('reads the draft flag, the order and the H2s in order', () => {
    expect(ordered('a.md', 2)).toEqual({
      file: 'a.md',
      draft: false,
      order: 2,
      h2s: [...PROJECT_H2S],
      hasPromptMarker: false,
      hasTodoMarker: false,
    });
  });
  it('counts draft only when it is exactly true, and order only when it is a number', () => {
    expect(parsed('a.md', 'name: A\ndraft: "true"\norder: "2"')).toMatchObject({
      draft: false,
      order: undefined,
    });
    expect(parsed('a.md', 'name: A\ndraft: true\norder: 2')).toMatchObject({
      draft: true,
      order: 2,
    });
  });
  it('accepts a curly apostrophe in the two headings that have one', () => {
    const curly = parsed('a.md', 'name: A\norder: 1', SECTIONS.replaceAll("'", '’'));
    expect(curly.h2s).toEqual([...PROJECT_H2S]);
  });
  it('counts only H2s: not a sub-heading, and not a ## line inside a code sample', () => {
    const body = `${SECTIONS}\n### A sub-heading\n\n\`\`\`powershell\n## not a heading\n\`\`\`\n`;
    expect(parsed('a.md', 'name: A\norder: 1', body).h2s).toEqual([...PROJECT_H2S]);
  });
  it('finds a prompt marker in the body, and a TODO(thomas) anywhere in the file', () => {
    const prompted = parsed('a.md', 'name: A\norder: 1', `${SECTIONS}\n<!-- prompt: more -->\n`);
    expect([prompted.hasPromptMarker, prompted.hasTodoMarker]).toEqual([true, false]);
    const todo = parsed('a.md', "name: A\nsummary: 'TODO(thomas): one line'\norder: 1");
    expect([todo.hasPromptMarker, todo.hasTodoMarker]).toEqual([false, true]);
  });
  it('reads a file with a UTF-8 BOM and CRLF endings the same as plain LF', () => {
    const plain = md('name: A\norder: 3');
    expect(parseProject('a.md', `\uFEFF${plain.replaceAll('\n', '\r\n')}`)).toEqual(
      parseProject('a.md', plain),
    );
  });
  it('does not take the front matter, or an H1 title, for a section', () => {
    expect(parsed('a.md', 'name: A\norder: 1', 'Just text.\n').h2s).toEqual([]);
    expect(parsed('a.md', 'name: A\norder: 1', `# Title\n\n${SECTIONS}`).h2s).toEqual([
      ...PROJECT_H2S,
    ]);
  });
  it('names the file when the front matter is missing', () => {
    expect(() => parseProject('a.md', SECTIONS)).toThrow(
      'a.md: frontmatter is missing or not valid YAML',
    );
  });
});

describe('checkProjects', () => {
  it('passes projects with the three sections and different orders', () => {
    expect(checkProjects([ordered('a.md', 1), ordered('b.md', 2), ordered('c.md', 3)])).toEqual([]);
  });
  it('rejects an order two published projects share, naming both files', () => {
    expect(checkProjects([ordered('a.md', 1), ordered('b.md', 2), ordered('c.md', 1)])).toEqual([
      'order 1 is used by more than one published project: a.md, c.md',
    ]);
  });
  it('reports shared orders lowest first', () => {
    const projects = [
      ordered('a.md', 5),
      ordered('b.md', 5),
      ordered('c.md', 2),
      ordered('d.md', 2),
    ];
    expect(checkProjects(projects)).toEqual([
      'order 2 is used by more than one published project: c.md, d.md',
      'order 5 is used by more than one published project: a.md, b.md',
    ]);
  });
  it('leaves a project with no order to the schema, which requires one', () => {
    expect(checkProjects([parsed('a.md', 'name: A'), parsed('b.md', 'name: B')])).toEqual([]);
  });
  it('lists the H2s it found, or "none"', () => {
    const one = parsed('a.md', 'name: A\norder: 1', '## What it does\n\nText.\n');
    const none = parsed('b.md', 'name: B\norder: 2', 'Text only.\n');
    expect(checkProjects([one, none])).toEqual([
      `a.md: ${H2_RULE}; found: What it does`,
      `b.md: ${H2_RULE}; found: none`,
    ]);
  });
  it('rejects the three sections in the wrong order', () => {
    const body = sections(["How it's built", 'What it does', "How it's tested"]);
    expect(checkProjects([parsed('a.md', 'name: A\norder: 1', body)])).toEqual([
      `a.md: ${H2_RULE}; found: How it's built, What it does, How it's tested`,
    ]);
  });
  it('rejects a fourth section', () => {
    const body = sections([...PROJECT_H2S, 'Roadmap']);
    expect(checkProjects([parsed('a.md', 'name: A\norder: 1', body)])).toEqual([
      `a.md: ${H2_RULE}; found: What it does, How it's built, How it's tested, Roadmap`,
    ]);
  });
  it('rejects leftover prompt markers and TODO(thomas) placeholders, in that order', () => {
    const marked = parsed(
      'a.md',
      "name: A\nsummary: 'TODO(thomas): one line'\norder: 1",
      `${SECTIONS}\n<!-- prompt: say more -->\n`,
    );
    expect(checkProjects([marked])).toEqual([`a.md: ${PROMPT_MARKER_RULE}`, `a.md: ${TODO_RULE}`]);
  });
  it('ignores a draft for every rule', () => {
    const draft = parsed(
      'draft.md',
      "name: D\nsummary: 'TODO(thomas)'\ndraft: true\norder: 1",
      '## Notes\n\n<!-- prompt: unfinished -->\n',
    );
    // The published project shares the draft's order, so the draft would trip all four rules.
    expect(checkProjects([ordered('a.md', 1), draft])).toEqual([]);
  });
  it('reports shared orders first, then each file in turn', () => {
    const bare = parsed('b.md', 'name: B\norder: 1', 'Text only.\n');
    const marked = parsed('c.md', 'name: C\norder: 2', `${SECTIONS}\n<!-- prompt: x -->\n`);
    expect(checkProjects([ordered('a.md', 1), bare, marked])).toEqual([
      'order 1 is used by more than one published project: a.md, b.md',
      `b.md: ${H2_RULE}; found: none`,
      `c.md: ${PROMPT_MARKER_RULE}`,
    ]);
  });
});

describe('the same rules for side quests', () => {
  it('calls a shared order one of side quests, not of projects', () => {
    expect(checkProjects([ordered('a.md', 1), ordered('b.md', 1)], 'side quest')).toEqual([
      'order 1 is used by more than one published side quest: a.md, b.md',
    ]);
  });
  it('holds a side quest to the same three sections and placeholders', () => {
    const marked = parsed('a.md', 'name: A\norder: 1', '<!-- prompt: x -->\n');
    expect(checkProjects([marked], 'side quest')).toEqual([
      `a.md: ${H2_RULE}; found: none`,
      `a.md: ${PROMPT_MARKER_RULE}`,
    ]);
  });
});

describe('checkProjectDirectories', () => {
  let root: string;
  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'project-rules-'));
  });
  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });
  const dirWith = async (name: string, files: Record<string, string>) => {
    const dir = path.join(root, name);
    await fs.mkdir(dir, { recursive: true });
    for (const [file, text] of Object.entries(files))
      await fs.writeFile(path.join(dir, file), text);
    return dir;
  };

  it('counts scanned and published files', async () => {
    const dir = await dirWith('projects', {
      'a.md': md('name: A\norder: 1'),
      'b.md': md('name: B\ndraft: true\norder: 1'),
    });
    expect(await checkProjectDirectories([dir])).toEqual({ scanned: 2, published: 1, errors: [] });
  });
  it('reports a missing directory as not found', async () => {
    const missing = path.join(root, 'nowhere');
    expect(await checkProjectDirectories([missing])).toEqual({
      scanned: 0,
      published: 0,
      errors: [`${missing}: directory not found`],
    });
  });
  it('fails on a directory that holds no project', async () => {
    const empty = await dirWith('empty', {});
    expect(await checkProjectDirectories([empty])).toEqual({
      scanned: 0,
      published: 0,
      errors: [`No project files found in: ${empty}`],
    });
  });
  it('does not take a screenshot folder, or the README inside it, for a project', async () => {
    const dir = await dirWith('projects', { 'a.md': md('name: A\norder: 1') });
    await dirWith(path.join('projects', 'a'), { 'README.md': '# How these were taken\n' });
    expect(await checkProjectDirectories([dir])).toEqual({ scanned: 1, published: 1, errors: [] });
  });
  it('names a side quest, and no project, for a folder of side quests', async () => {
    const empty = await dirWith('empty', {});
    const shared = await dirWith('shared', {
      'a.md': md('name: A\norder: 1'),
      'b.md': md('name: B\norder: 1'),
    });
    expect((await checkProjectDirectories([empty, shared], 'side quest')).errors).toEqual([
      `No side quest files found in: ${empty}`,
      `order 1 is used by more than one published side quest: ${path.join(shared, 'a.md')}, ${path.join(shared, 'b.md')}`,
    ]);
  });
  it('checks each directory as its own collection', async () => {
    const a = await dirWith('a', { 'one.md': md('name: One\norder: 1') });
    const b = await dirWith('b', { 'two.md': md('name: Two\norder: 1') });
    expect(await checkProjectDirectories([a, b])).toEqual({ scanned: 2, published: 2, errors: [] });
  });
  it('turns a file it cannot parse into an error, ahead of the rule messages', async () => {
    const dir = await dirWith('projects', {
      'a.md': 'no front matter\n',
      'b.md': md('name: B\norder: 1', 'Text only.\n'),
    });
    expect(await checkProjectDirectories([dir])).toEqual({
      scanned: 2,
      published: 1,
      errors: [
        `${path.join(dir, 'a.md')}: frontmatter is missing or not valid YAML`,
        `${path.join(dir, 'b.md')}: ${H2_RULE}; found: none`,
      ],
    });
  });
});
