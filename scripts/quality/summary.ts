// `npm run quality:summary` (spec §8.10): what one run of the gates left under reports/, written as
// the file that /quality draws and that the release image ships. It reads reports and runs no gate,
// so a gate that did not run cannot pass here.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { PHOTO_MANIFEST } from '../../src/lib/photo-manifest';
import type { PhotoManifest } from '../../src/lib/photos-schema';
import { parseQualitySummary, type QualitySummary } from '../../src/lib/quality-schema';
import site from '../../src/site.config';
import { reportBelongsTo } from '../e2e/junit';
import { PASSES } from '../e2e/passes';
import { builtPages } from '../prod/lighthouse-config';
import {
  a11yGate,
  containerGate,
  e2eGate,
  lighthouseGate,
  linksGate,
  placeholdersGate,
  privacyGate,
  smokeGate,
  unitGate,
  visualGate,
  type GateResult,
  type MeasuredPage,
} from './gates';
import { countJUnit, sum, type Counts } from './junit';
import { buildOf, contentOf, gatesOf, splitSideProjectPages, verdict } from './summarise';

const JUNIT = 'reports/junit';
const LIGHTHOUSE = 'reports/lighthouse';
/**
 * Holds the summary and nothing else: the release image is built from this folder alone. It is
 * removed before a report is read, so that a run which stops on the way leaves no earlier summary.
 */
const OUT = 'reports/quality';
const SUMMARY = `${OUT}/summary.json`;
/** The side projects' sources, which tell their pages from the case studies'. */
const SIDE_PROJECTS = 'src/content/side-projects';

/** A JSON file parsed, or `undefined` when it is not there. One that does not parse is named. */
function json<T>(file: string): T | undefined {
  if (!existsSync(file)) return undefined;
  const text = readFileSync(file, 'utf8');
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    throw new Error(`${file} could not be read as JSON: ${why}`, { cause: error });
  }
}

/** The test cases of a JUnit file, or `undefined` when it is not there. */
function junit(file: string): Counts | undefined {
  return existsSync(file) ? countJUnit(readFileSync(file, 'utf8')) : undefined;
}

/** The files that Cypress wrote for one pass, one for each spec, counted together. */
function passCounts(pass: string): Counts | undefined {
  const files = existsSync(JUNIT)
    ? readdirSync(JUNIT).filter((file) => reportBelongsTo(file, pass))
    : [];
  if (files.length === 0) return undefined;
  return sum(files.map((file) => countJUnit(readFileSync(`${JUNIT}/${file}`, 'utf8'))));
}

interface ManifestEntry {
  url: string;
  isRepresentativeRun: boolean;
  jsonPath: string;
  summary: { performance: number };
}

/**
 * The median run of each page. The manifest names its files as the machine that wrote them did.
 * `undefined` where the manifest or the report of one of those runs is not there, or that report
 * holds no layout shift: a shift that nobody measured is never published.
 */
function measuredPages(): MeasuredPage[] | undefined {
  const manifest = json<ManifestEntry[]>(`${LIGHTHOUSE}/manifest.json`);
  const pages = manifest
    ?.filter((entry) => entry.isRepresentativeRun)
    .map((entry) => {
      const file = entry.jsonPath.split(/[\\/]/).at(-1) ?? '';
      const run = json<{ audits?: Record<string, { numericValue?: unknown }> }>(
        `${LIGHTHOUSE}/${file}`,
      );
      const layoutShift = run?.audits?.['cumulative-layout-shift']?.numericValue;
      if (typeof layoutShift !== 'number') return undefined;
      return {
        path: new URL(entry.url).pathname,
        performance: entry.summary.performance,
        layoutShift,
      };
    });
  return pages?.every((page) => page !== undefined) ? pages : undefined;
}

function gateResults(): Record<string, GateResult> {
  return {
    unit: unitGate(junit(`${JUNIT}/unit.xml`)),
    e2e: e2eGate(PASSES.map(({ name }) => passCounts(name))),
    visual: visualGate(junit(`${JUNIT}/visual.xml`), json('reports/visual/results.json')),
    a11y: a11yGate(junit(`${JUNIT}/a11y.xml`), json('reports/a11y/results.json')),
    smoke: smokeGate(junit(`${JUNIT}/smoke.xml`), json('reports/smoke/results.json')),
    links: linksGate(json('reports/links.json')),
    privacy: privacyGate(json('reports/privacy.json')),
    lighthouse: lighthouseGate(
      measuredPages(),
      json<unknown[]>(`${LIGHTHOUSE}/assertions.json`)?.length,
    ),
    container: containerGate(junit(`${JUNIT}/container.xml`)),
    placeholders: placeholdersGate(json('reports/placeholders.json')),
  };
}

/** What the real build holds. */
function content(): QualitySummary['content'] {
  const manifest = json<PhotoManifest>(PHOTO_MANIFEST);
  // `builtPages` reads the manifest itself, and throws where there is none.
  const { products, sideProjectPages } = manifest
    ? builtPages('dist')
    : { products: [], sideProjectPages: [] };
  const sideProjectIds = readdirSync(SIDE_PROJECTS)
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.slice(0, -'.md'.length));
  return contentOf({
    products,
    ...splitSideProjectPages(sideProjectPages, sideProjectIds),
    albums: manifest?.albums ?? [],
  });
}

function run(): 0 | 1 {
  const options = process.argv.slice(2);
  if (options.some((option) => option !== '--allow-placeholders')) {
    throw new Error('Usage: npm run quality:summary [-- --allow-placeholders]');
  }
  rmSync(OUT, { recursive: true, force: true });
  const summary: QualitySummary = {
    schemaVersion: 1,
    build: buildOf(process.env, site.repository, new Date()),
    gates: gatesOf(gateResults()),
    content: content(),
  };
  const text = `${JSON.stringify(summary, null, 2)}\n`;
  if (!parseQualitySummary(JSON.parse(text))) {
    throw new Error('The summary does not pass its own parser, so /quality could not read it');
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(SUMMARY, text);

  for (const { id, status, figures } of summary.gates) {
    const figured = figures.map(({ label, value }) => `${label} ${value}`).join(', ');
    console.log(`${id.padEnd(12)}  ${status.padEnd(7)}  ${figured}`);
  }
  console.log('');
  const { code, placeholdersAllowed, lines } = verdict(
    summary.gates,
    options.includes('--allow-placeholders'),
  );
  for (const line of lines) {
    if (placeholdersAllowed) console.log(line);
    else console.error(line);
  }
  console.log(`Wrote ${SUMMARY}${code === 0 ? '' : ', of a run that did not pass'}`);
  return code;
}

try {
  process.exitCode = run();
} catch (error) {
  // The message says what to change. A stack would only bury it.
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
