// What the placeholder gate looks for (spec §6.6): the texts and the files that were left for the
// owner. The link gate asks the same rule which files are missing.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PROMPT_MARKER, TODO_MARKER } from '../content/markdown-file';

export const MARKERS = [TODO_MARKER, 'linkedin.com/in/TODO', PROMPT_MARKER] as const;

export interface Finding {
  readonly page: string;
  readonly marker: string;
  readonly count: number;
}

export interface PlaceholderReport {
  readonly pagesRead: number;
  readonly findings: readonly Finding[];
  readonly missingFiles: readonly string[]; // as a visitor asks for them: '/cv/a.pdf'
}

export function placeholdersIn(page: string, html: string): Finding[] {
  return MARKERS.map((marker) => ({ page, marker, count: html.split(marker).length - 1 })).filter(
    ({ count }) => count > 0,
  );
}

/** The files that the site links to and the owner has still to add. */
export function missingFiles(build: string, site: { cv: string }): string[] {
  return [site.cv].filter((path) => !existsSync(join(build, path)));
}

export function placeholderCount({ findings, missingFiles }: PlaceholderReport): number {
  return findings.reduce((total, { count }) => total + count, missingFiles.length);
}

export function placeholderProblems(report: PlaceholderReport): string[] {
  const { pagesRead, findings, missingFiles } = report;
  if (pagesRead === 0) return ['read no page'];
  return [
    ...findings.map(
      ({ page, marker, count }) =>
        `${page}: "${marker}" ${count === 1 ? 'once' : `${count} times`}`,
    ),
    ...missingFiles.map((path) => `${path} is linked from the site and is not in the build`),
  ];
}
