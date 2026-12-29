// What a GitHub release says (scripts/ci/release-notes.ts).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  archiveName,
  commitLine,
  parseCommits,
  releaseBody,
  releaseName,
  type ReleaseFacts,
} from '../../scripts/ci/release-notes';
import { parseQualitySummary } from '../../src/lib/quality-schema';

const summary = parseQualitySummary(
  JSON.parse(readFileSync('fixtures/quality/summary.json', 'utf8')),
);
const gate = (id: string, label: string, status: 'passed' | 'failed' | 'missing') => ({
  id,
  label,
  status,
  figures: [
    { label: 'Links checked', value: '249' },
    { label: 'Broken', value: '0' },
  ],
  detail: {},
});

const facts: ReleaseFacts = {
  repository: 'https://github.com/hotdog-Studio/hotdog-studio',
  version: '0.2.0',
  previousTag: 'v0.1.0',
  gates: [gate('links', 'Links', 'passed')],
  commits: [
    { sha: 'abc1234', subject: 'feat: a new page' },
    { sha: 'def5678', subject: 'fix: an old one' },
  ],
  archive: 'hotdog-studio-v0.2.0-test-reports.tar.gz',
};
const body = (changes: Partial<ReleaseFacts> = {}): string => releaseBody({ ...facts, ...changes });
/** `count` commits, each with a subject of about `length` characters. */
const commits = (count: number, length = 10) =>
  Array.from({ length: count }, (_, at) => ({
    sha: `c${at}`,
    subject: `fix: ${at} ${'x'.repeat(length)}`,
  }));

describe('the names of a release', () => {
  it('are made from the version', () => {
    expect(releaseName('0.2.0')).toBe('hotdog.studio v0.2.0');
    expect(archiveName('0.2.0')).toBe('hotdog-studio-v0.2.0-test-reports.tar.gz');
  });
});

describe('the body of a release', () => {
  it('has the tests, then what is attached, then the changes', () => {
    expect(body()).toBe(
      [
        '## Tests',
        '',
        'Every gate passed on this commit before it was released.',
        '',
        '| Gate | Status | Figures |',
        '| --- | --- | --- |',
        '| Links | passed | 249 links checked, 0 broken |',
        '',
        "The reports of this build are attached (`hotdog-studio-v0.2.0-test-reports.tar.gz`: JUnit XML files, Lighthouse's HTML reports, and the results of the accessibility, link and photo-privacy checks as JSON), and the site shows the results of the build that it is running on https://hotdog.studio/quality.",
        '',
        '## Changes',
        '',
        '- feat: a new page (abc1234)',
        '- fix: an old one (def5678)',
        '',
        '[Compare v0.1.0...v0.2.0](https://github.com/hotdog-Studio/hotdog-studio/compare/v0.1.0...v0.2.0)',
        '',
      ].join('\n'),
    );
  });

  it('has a row for each gate of the summary, in its order, with every figure', () => {
    const gates = summary?.gates ?? [];
    expect(gates.length).toBeGreaterThan(5);
    const rows = body({ gates })
      .split('\n')
      .filter((line) => line.startsWith('| ') && !/^\| (Gate|---) /.test(line));
    expect(rows.map((row) => row.split(' | ')[0])).toEqual(gates.map(({ label }) => `| ${label}`));
    expect(rows[0]).toBe('| Unit and component tests | passed | 707 tests, 0 failed, 0 skipped |');
  });

  // The text follows the file: it never takes for granted that a released build passed.
  it('says which gates did not pass, and never that every one did', () => {
    const text = body({
      gates: [
        gate('unit', 'Unit', 'passed'),
        gate('links', 'Links', 'failed'),
        gate('privacy', 'Photo privacy', 'missing'),
      ],
    });
    expect(text).toContain(
      'Not every gate passed on this commit before it was released: Links (failed), Photo privacy (missing).',
    );
    expect(text).not.toContain('Every gate passed');
  });

  it('claims nothing where the summary names no gate', () => {
    expect(body({ gates: [] })).toContain('The summary of this build names no gate.');
    expect(body({ gates: [] })).not.toContain('Every gate passed');
  });

  it('claims no attached report where none is attached', () => {
    const text = body({ archive: undefined });
    expect(text).not.toContain('attached');
    expect(text).toContain(
      'The reports of this build are kept on the build server, and the site shows the results of the build that it is running on https://hotdog.studio/quality.',
    );
  });

  it('has no link to compare where there is no tag before this one', () => {
    expect(body({ previousTag: undefined })).not.toContain('Compare');
  });

  it('says that there are no commits, for the same commit released again', () => {
    expect(body({ commits: [] })).toContain('## Changes\n\nNo commits since v0.1.0.\n');
  });

  it('folds a list of more than forty commits away, and not one of forty', () => {
    expect(body({ commits: commits(40) })).not.toContain('<details>');
    const folded = body({ commits: commits(41) });
    expect(folded).toContain('<details><summary>41 commits</summary>\n\n- fix: 0 ');
    expect(folded).toMatch(/- fix: 40 x+ \(c40\)\n\n<\/details>\n/);
  });

  it('stays under 120,000 characters, and says how many commits it left out', () => {
    const text = body({ commits: commits(900, 300) });
    expect(text.length).toBeLessThan(120_000);
    // Cut at the limit and not far below it.
    expect(text.length).toBeGreaterThan(119_000);
    const kept = text.split('\n').filter((line) => line.startsWith('- fix: ')).length;
    expect(text).toContain(`- … and ${900 - kept} more (see the compare link)\n\n</details>\n`);
    expect(text).toContain('[Compare v0.1.0...v0.2.0]');
  });
});

describe('a commit in the list', () => {
  const line = (subject: string) => commitLine({ sha: 'abc1234', subject });

  it('is its subject and its short hash', () => {
    expect(line('feat: a thing')).toBe('- feat: a thing (abc1234)');
  });

  // A subject is text: nothing in it is markup, and nobody is told of a release by being named in it.
  it('escapes markup, so that a subject is read as it was written', () => {
    expect(line('fix: <b> & *so* _on_ [here](there) `code` | #12 ~x~ $y$ \\z')).toBe(
      '- fix: &lt;b&gt; &amp; \\*so\\* \\_on\\_ \\[here\\](there) \\`code\\` \\| \\#12 \\~x\\~ \\$y\\$ \\\\z (abc1234)',
    );
  });

  it('breaks a mention, so that nobody is notified', () => {
    const text = line('chore(deps): bump @types/node, as @someone asked');
    expect(text).toContain('@\u200btypes/node, as @\u200bsomeone asked');
    expect(text).not.toMatch(/@\w/);
  });

  it('keeps a subject that starts like a list or a numbered line on one line of text', () => {
    expect(line('- a dash')).toBe('- \\- a dash (abc1234)');
    expect(line('1. first')).toBe('- 1\\. first (abc1234)');
  });
});

describe('the commits file', () => {
  it('is a short hash, a tab and a subject on each line, newest first', () => {
    expect(parseCommits('abc1234\tfeat: a\tand a tab\r\ndef5678\tfix: b\n\n')).toEqual([
      { sha: 'abc1234', subject: 'feat: a\tand a tab' },
      { sha: 'def5678', subject: 'fix: b' },
    ]);
    expect(parseCommits('')).toEqual([]);
  });
});
