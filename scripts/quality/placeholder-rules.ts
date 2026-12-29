// What the placeholder gate looks for (spec §6.6): the texts and the files that were left for the
// owner. A site with no CV is noted and is no placeholder: the owner may release the site before
// they have one. The link gate asks the same rule which files are missing.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PROMPT_MARKER, TODO_MARKER } from '../content/markdown-file';

export const MARKERS = [TODO_MARKER, 'linkedin.com/in/TODO', PROMPT_MARKER] as const;

const NO_CV =
  'no CV is set, so "Download CV" is not a link. When there is one, put the PDF in public/cv/ and set cv in src/site.config.ts';

export interface Finding {
  readonly page: string;
  readonly marker: string;
  readonly count: number;
}

export interface PlaceholderReport {
  readonly pagesRead: number;
  readonly findings: readonly Finding[];
  readonly missingFiles: readonly string[]; // as a visitor asks for them: '/cv/a.pdf'
  readonly noCv: boolean; // the site config gives no CV, so there is none to miss
}

export function placeholdersIn(page: string, html: string): Finding[] {
  return MARKERS.map((marker) => ({ page, marker, count: html.split(marker).length - 1 })).filter(
    ({ count }) => count > 0,
  );
}

/** The files that the site links to and the owner has still to add. */
export function missingFiles(build: string, site: { cv?: string | undefined }): string[] {
  return site.cv === undefined || existsSync(join(build, site.cv)) ? [] : [site.cv];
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

/** What the gate says of the build without failing for it. */
export function placeholderNotes({ noCv }: PlaceholderReport): string[] {
  return noCv ? [NO_CV] : [];
}
