// What a GitHub release says: its name, its body and the name of the archive it carries. Plain
// functions of what one build left. release-publish.ts sends it.
import type { Gate } from '../../src/lib/quality-schema';

export interface Commit {
  readonly sha: string; // the short hash
  readonly subject: string;
}

export interface ReleaseFacts {
  readonly repository: string; // its address on GitHub
  readonly version: string; // MAJOR.MINOR.PATCH
  readonly previousTag: string | undefined; // the tag that the version was counted from
  readonly gates: readonly Gate[];
  readonly commits: readonly Commit[]; // since that tag, newest first
  readonly archive: string | undefined; // the name of the attached file, where one is attached
}

export const releaseName = (version: string): string => `hotdog.studio v${version}`;

export const archiveName = (version: string): string =>
  `hotdog-studio-v${version}-test-reports.tar.gz`;

/** What the site draws the summary of its own build on. */
const QUALITY_PAGE = 'https://hotdog.studio/quality';
/** GitHub refuses a body over 125,000 characters. */
const BODY_BUDGET = 120_000;
/** A longer list of commits is folded away. */
const COMMITS_SHOWN = 40;

/** The commits file: `<short hash><tab><subject>` on each line. */
export function parseCommits(text: string): Commit[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line !== '')
    .map((line) => {
      const [sha = '', ...subject] = line.split('\t');
      return { sha, subject: subject.join('\t') };
    });
}

/**
 * A subject as text in Markdown: nothing in it is markup, and an `@name` notifies nobody, by a
 * character of no width after the `@`.
 */
function asText(subject: string): string {
  return (
    subject
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replace(/[\\`*_[\]|#~$]/g, '\\$&')
      // What would start a list of its own inside the list.
      .replace(/^([-+])(?=\s)/, '\\$1')
      .replace(/^(\d+)([.)])(?=\s)/, '$1\\$2')
      .replace(/@(?=[\w-])/g, '@\u200b')
  );
}

/** One commit as a line of the list. */
export const commitLine = ({ sha, subject }: Commit): string => `- ${asText(subject)} (${sha})`;

/** A cell of a table, in which a `|` would start the next. */
const cell = (text: string): string => text.replaceAll('|', '\\|');

function testsSection(gates: readonly Gate[]): string {
  const wrong = gates.filter(({ status }) => status !== 'passed');
  const rows = gates.map(({ label, status, figures }) => {
    const figured = figures.map((figure) => `${figure.value} ${figure.label.toLowerCase()}`);
    return `| ${cell(label)} | ${status} | ${cell(figured.join(', '))} |`;
  });
  let sentence = 'Every gate passed on this commit before it was released.';
  if (gates.length === 0) sentence = 'The summary of this build names no gate.';
  if (wrong.length > 0) {
    const named = wrong.map(({ label, status }) => `${label} (${status})`).join(', ');
    sentence = `Not every gate passed on this commit before it was released: ${named}.`;
  }
  const table = ['| Gate | Status | Figures |', '| --- | --- | --- |', ...rows];
  return ['## Tests', '', sentence, '', ...table, ''].join('\n');
}

function reportsParagraph(archive: string | undefined): string {
  const site = `shows the results of the build that it is running on ${QUALITY_PAGE}.`;
  if (archive === undefined) {
    return `The reports of this build are kept on the build server, and the site ${site}\n`;
  }
  return `The reports of this build are attached (\`${archive}\`: JUnit XML files, Lighthouse's HTML reports, and the results of the accessibility, link and photo-privacy checks as JSON), and the site ${site}\n`;
}

/** The commits, as many as fit into `room` characters, and then how many are left. */
function commitList(commits: readonly Commit[], room: number, more: string): string {
  const folded = commits.length > COMMITS_SHOWN;
  const open = folded ? `<details><summary>${commits.length} commits</summary>\n\n` : '';
  const close = folded ? '\n</details>\n' : '';
  const cut = (left: number): string => `- … and ${left} more${more}\n`;
  const lines = commits.map((commit) => `${commitLine(commit)}\n`);
  const whole = lines.join('');
  if (open.length + whole.length + close.length <= room) return `${open}${whole}${close}`;
  let left = room - open.length - close.length - cut(commits.length).length;
  let kept = 0;
  for (const line of lines) {
    if (line.length > left) break;
    left -= line.length;
    kept += 1;
  }
  return `${open}${lines.slice(0, kept).join('')}${cut(commits.length - kept)}${close}`;
}

export function releaseBody(facts: ReleaseFacts): string {
  const { repository, version, previousTag, gates, commits, archive } = facts;
  const tag = `v${version}`;
  const head = [testsSection(gates), reportsParagraph(archive), '## Changes\n\n'].join('\n');
  const compare = previousTag
    ? `\n[Compare ${previousTag}...${tag}](${repository}/compare/${previousTag}...${tag})\n`
    : '';
  if (commits.length === 0) {
    return `${head}No commits${previousTag ? ` since ${previousTag}` : ''}.\n${compare}`;
  }
  const room = BODY_BUDGET - 1 - head.length - compare.length;
  const more = previousTag ? ' (see the compare link)' : '';
  return `${head}${commitList(commits, room, more)}${compare}`;
}
