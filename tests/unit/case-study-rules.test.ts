import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { YAMLParseError } from 'yaml';
import { checkDirectories, checkStudies, parseStudy } from '../../scripts/content/case-study-rules';

const md = (front: string, body = 'Text.\n') => `---\n${front}\n---\n\n${body}`;
const parsed = (file: string, front: string, body?: string) => parseStudy(file, md(front, body));
const PROMPT = '<!-- prompt: x -->\n';

/** What `fn` throws, so a test can look at more than the message. */
const thrownBy = (fn: () => unknown): unknown => {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to throw');
};

const PROMPT_MARKER_RULE =
  'remove the scaffold prompt markers (<!-- prompt: … -->) before publishing';
const TODO_RULE = 'replace the TODO(thomas) placeholders before publishing';

describe('parseStudy', () => {
  it('reads the draft flag and finds no scaffolding in a finished file', () => {
    expect(parsed('a.md', 'title: A')).toEqual({
      file: 'a.md',
      draft: false,
      hasPromptMarker: false,
      hasTodoMarker: false,
    });
  });
  it('counts draft only when the value is exactly true', () => {
    expect(parsed('a.md', 'title: A\ndraft: 1').draft).toBe(false);
    expect(parsed('a.md', 'title: A\ndraft: "true"').draft).toBe(false);
    expect(parsed('a.md', 'title: A\ndraft: true').draft).toBe(true);
  });
  it('finds a prompt marker in the body, and a TODO(thomas) anywhere in the file', () => {
    expect(parsed('a.md', 'title: A', PROMPT)).toMatchObject({
      hasPromptMarker: true,
      hasTodoMarker: false,
    });
    expect(parsed('a.md', "title: A\nsummary: 'TODO(thomas): x'")).toMatchObject({
      hasPromptMarker: false,
      hasTodoMarker: true,
    });
    expect(parsed('a.md', 'title: A', 'TODO(thomas): add the numbers.\n').hasTodoMarker).toBe(true);
  });
  it('reads a file with a UTF-8 BOM and CRLF endings the same as plain LF', () => {
    const lf = `---\ntitle: A\nsummary: 'TODO(thomas): x'\ndraft: true\n---\n${PROMPT}`;
    const bomCrlf = `\uFEFF${lf.replaceAll('\n', '\r\n')}`;
    expect(parseStudy('a.md', bomCrlf)).toEqual(parseStudy('a.md', lf));
    // The comparison only means something if every field has a non-default value.
    expect(parseStudy('a.md', lf)).toEqual({
      file: 'a.md',
      draft: true,
      hasPromptMarker: true,
      hasTodoMarker: true,
    });
  });
  it('names the file when the frontmatter is missing', () => {
    expect(() => parseStudy('a.md', '## Context\n')).toThrow(
      'a.md: frontmatter is missing or not valid YAML',
    );
  });
  it.each([
    ['invalid YAML', '---\ntitle: [unclosed\n---\n'],
    ['a YAML list', '---\n- a\n---\n'],
    ['plain text', '---\njust text\n---\n'],
    ['only a comment', '---\n# nothing here\n---\n'],
  ])('names the file when the frontmatter is %s', (_label, source) => {
    expect(() => parseStudy('a.md', source)).toThrow(
      'a.md: frontmatter is missing or not valid YAML',
    );
  });
  it('keeps the YAML error, with its line and column in the file', () => {
    // An unquoted ": " inside a value is the likeliest slip when a summary is edited by hand.
    const source = md('title: A\nsummary: TODO(thomas): one sentence');
    expect(() => parseStudy('a.md', source)).toThrow(
      /^a\.md: frontmatter is missing or not valid YAML: .+ at line 3, column 10/,
    );
  });
  it('passes the YAML error on as the cause', () => {
    const error = thrownBy(() => parseStudy('a.md', md('title: A\nsummary: a: b')));
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).cause).toBeInstanceOf(YAMLParseError);
  });
});

describe('checkStudies', () => {
  it('passes a published study whatever its headings are', () => {
    expect(
      checkStudies([
        parsed('a.md', 'title: A', '## Context\n\nText.\n\n## Anything else\n\nText.\n'),
        parsed('b.md', 'title: B', 'Just text.\n'),
      ]),
    ).toEqual([]);
  });
  it('rejects leftover prompt markers', () => {
    expect(checkStudies([parsed('a.md', 'title: A', PROMPT)])).toEqual([
      `a.md: ${PROMPT_MARKER_RULE}`,
    ]);
  });
  it('rejects a TODO(thomas) placeholder in the frontmatter', () => {
    const study = parsed('a.md', "title: A\nsummary: 'TODO(thomas): one sentence.'");
    expect(checkStudies([study])).toEqual([`a.md: ${TODO_RULE}`]);
  });
  it('rejects a TODO(thomas) placeholder in the body', () => {
    const study = parsed('a.md', 'title: A', 'TODO(thomas): add the numbers.\n');
    expect(checkStudies([study])).toEqual([`a.md: ${TODO_RULE}`]);
  });
  it('ignores a draft for both rules', () => {
    const draft = parsed('z.md', "title: Z\nsummary: 'TODO(thomas): x'\ndraft: true", PROMPT);
    // The draft breaks both rules, so passing means it was skipped.
    expect([draft.hasPromptMarker, draft.hasTodoMarker]).toEqual([true, true]);
    expect(checkStudies([draft])).toEqual([]);
  });
  it('reports each file in the order given: its prompt markers, then its TODOs', () => {
    expect(
      checkStudies([
        // The placeholder comes first in the file, so only the rule order can put it last.
        parsed('a.md', 'title: A', `TODO(thomas): x\n\n${PROMPT}`),
        parsed('b.md', 'title: B', PROMPT),
        parsed('c.md', 'title: C'),
      ]),
    ).toEqual([`a.md: ${PROMPT_MARKER_RULE}`, `a.md: ${TODO_RULE}`, `b.md: ${PROMPT_MARKER_RULE}`]);
  });
});

describe('checkDirectories', () => {
  let tmp: string;
  beforeEach(async () => {
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'cs-'));
  });
  afterEach(async () => {
    await fs.rm(tmp, { recursive: true, force: true });
  });

  /** Creates a directory inside the temp directory, holding the given files. */
  const makeDir = async (name: string, files: Record<string, string> = {}) => {
    const dir = path.join(tmp, name);
    await fs.mkdir(dir, { recursive: true });
    for (const [file, content] of Object.entries(files)) {
      await fs.writeFile(path.join(dir, file), content);
    }
    return dir;
  };

  it('counts scanned and published files', async () => {
    const dir = await makeDir('case-studies', {
      'published.md': md('title: P'),
      'draft.md': md('title: D\ndraft: true', PROMPT),
    });
    expect(await checkDirectories([dir])).toEqual({ scanned: 2, published: 1, errors: [] });
  });
  it('reports a missing directory as not found', async () => {
    const missing = path.join(tmp, 'missing');
    expect((await checkDirectories([missing])).errors).toEqual([`${missing}: directory not found`]);
  });
  it('fails instead of passing when no files were scanned', async () => {
    const empty = await makeDir('empty');
    const { scanned, errors } = await checkDirectories([empty]);
    expect(scanned).toBe(0);
    expect(errors).toContain(`No case-study files found in: ${empty}`);
  });
  it('reports an empty directory even when another one has files', async () => {
    const full = await makeDir('full', { 'a.md': md('title: A') });
    const empty = await makeDir('empty', { 'notes.txt': 'x' });
    expect(await checkDirectories([full, empty])).toEqual({
      scanned: 1,
      published: 1,
      errors: [`No case-study files found in: ${empty}`],
    });
  });
  it('reports each empty directory on its own', async () => {
    const [a, b] = [await makeDir('a'), await makeDir('b')];
    expect((await checkDirectories([a, b])).errors).toEqual([
      `No case-study files found in: ${a}`,
      `No case-study files found in: ${b}`,
    ]);
  });
  it('adds up the files of every directory it is given', async () => {
    const files = { 'a.md': md('title: A'), 'd.md': md('title: D\ndraft: true', PROMPT) };
    const [a, b] = [await makeDir('a', files), await makeDir('b', files)];
    expect(await checkDirectories([a, b])).toEqual({ scanned: 4, published: 2, errors: [] });
  });
  it('turns a file it cannot parse into an error and still counts it as scanned', async () => {
    const dir = await makeDir('case-studies', {
      'broken.md': '## Context\n',
      'ok.md': md('title: OK'),
    });
    expect(await checkDirectories([dir])).toEqual({
      scanned: 2,
      published: 1,
      errors: [`${path.join(dir, 'broken.md')}: frontmatter is missing or not valid YAML`],
    });
  });
  it('reports a file it cannot parse before the rule messages', async () => {
    const dir = await makeDir('case-studies', {
      'a.md': md('title: A', PROMPT),
      'b.md': '## Context\n',
    });
    const { errors } = await checkDirectories([dir]);
    expect(errors.map((error) => error.split(': ')[0])).toEqual([
      path.join(dir, 'b.md'),
      path.join(dir, 'a.md'),
    ]);
  });
  it('reads only the .md files directly inside a directory, sorted by name', async () => {
    const unfinished = md('title: X', PROMPT);
    const dir = await makeDir('case-studies', {
      'a.md': unfinished,
      'B.md': unfinished,
      'notes.txt': 'x',
    });
    await makeDir(path.join('case-studies', 'nested'), { 'c.md': unfinished });
    const { scanned, errors } = await checkDirectories([dir]);
    expect(scanned).toBe(2);
    expect(errors.map((error) => error.split(': ')[0])).toEqual([
      path.join(dir, 'B.md'),
      path.join(dir, 'a.md'),
    ]);
  });
});
