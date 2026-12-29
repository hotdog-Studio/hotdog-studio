// The archive that a GitHub release carries: which reports of a build go into it, and the tar that
// holds them. Screenshots and Lighthouse's JSON stay behind, and no picture of a page is in what goes:
// Lighthouse is told to take none (scripts/prod/lighthouse-config.ts), and the guard
// (release-guard.ts) keeps back an archive with one in it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

/** What the reports are read through. */
export interface ReportReader {
  read(path: string): Buffer | undefined; // undefined when the file is not there
  list(folder: string): string[]; // the names in a folder; none when the folder is not there
}

export interface ArchiveFile {
  readonly name: string; // inside the archive's one folder
  readonly content: Buffer;
}

export interface ReportFile extends ArchiveFile {
  readonly source: string; // where it came from, or the name itself for one that is made here
}

const REPORTS = 'reports';

/** Each part of the archive: a file of reports/, or those of a folder there that end a given way. */
const PARTS: readonly { path: string; ending?: string; says: string }[] = [
  {
    path: 'junit',
    ending: '.xml',
    says: 'the results of the unit, browser, visual, accessibility, smoke, container and release tests, as JUnit XML',
  },
  {
    path: 'lighthouse',
    ending: '.report.html',
    says: "Lighthouse's HTML reports, of each run of each page that it measures",
  },
  { path: 'a11y/results.json', says: 'what axe found on every page' },
  { path: 'smoke/results.json', says: 'what each page of the smoke test did wrong, if anything' },
  { path: 'links.json', says: 'the result of the link check' },
  {
    path: 'privacy.json',
    says: 'the result of the search of the images for camera and location data',
  },
  {
    path: 'placeholders.json',
    says: 'the result of the search for text that was left to be filled in',
  },
  {
    path: 'quality/summary.json',
    says: 'the summary of the gates, which https://hotdog.studio/quality draws',
  },
];

function readme(version: string): string {
  const lines = PARTS.map(({ path, ending, says }) => {
    const name = ending ? `${path}/` : path;
    return `${name.padEnd(22)}${says}`;
  });
  return `The test reports of hotdog.studio v${version}.\n\n${lines.join('\n')}\n\nNo picture of a page is in this archive.\n`;
}

/** The files of the archive, the README first, and what is not there to be put into it. */
export function collectReports(
  version: string,
  reader: ReportReader,
): { files: ReportFile[]; missing: string[] } {
  const files: ReportFile[] = [
    { name: 'README.txt', source: 'README.txt', content: Buffer.from(readme(version)) },
  ];
  const missing: string[] = [];
  for (const { path, ending } of PARTS) {
    const names = ending
      ? reader
          .list(`${REPORTS}/${path}`)
          .filter((file) => file.endsWith(ending))
          .sort()
          .map((file) => `${path}/${file}`)
      : [path];
    const found = names.flatMap((name) => {
      const source = `${REPORTS}/${name}`;
      const content = reader.read(source);
      return content ? [{ name, source, content }] : [];
    });
    if (found.length === 0) missing.push(`${REPORTS}/${path}${ending ? `/*${ending}` : ''}`);
    files.push(...found);
  }
  return { files, missing };
}

/** A gzipped tar of one folder named `folder`, which holds `files`. It runs the `tar` program. */
export function packWithTar(folder: string, files: readonly ArchiveFile[]): Buffer {
  const work = mkdtempSync(join(tmpdir(), 'release-archive-'));
  try {
    for (const { name, content } of files) {
      const to = join(work, folder, name);
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, content);
    }
    const archive = `${folder}.tar.gz`;
    // Relative names, from inside the folder: a tar takes `C:\…` for a file on another machine.
    execFileSync('tar', ['-czf', archive, folder], {
      cwd: work,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return readFileSync(join(work, archive));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
