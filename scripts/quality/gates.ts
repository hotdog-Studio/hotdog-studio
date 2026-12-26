// What each gate of /quality is read from, and when it has passed (spec §8.10). A gate that is given
// `undefined` for a report is missing, never passed. The wording of the figures is that of
// fixtures/quality/summary.json.
import type { Gate } from '../../src/lib/quality-schema';
import { sum, type Counts } from './junit';
import { placeholderCount, type PlaceholderReport } from './placeholder-rules';

export type GateResult = Pick<Gate, 'status' | 'figures' | 'detail'>;

export const MISSING: GateResult = { status: 'missing', figures: [], detail: {} };

/** A figure's name as the page shows it, its key in the detail, and its number. */
type Measure = readonly [label: string, key: string, value: number];

function result(passed: boolean, measures: readonly Measure[]): GateResult {
  return {
    status: passed ? 'passed' : 'failed',
    figures: measures.map(([label, , value]) => ({ label, value: String(value) })),
    detail: Object.fromEntries(measures.map(([, key, value]) => [key, value])),
  };
}

/** Tests ran, and every one of them passed: none failed and none was left out. */
const allPassed = ({ tests, failed, skipped }: Counts): boolean =>
  tests > 0 && failed === 0 && skipped === 0;

export function unitGate(counts: Counts | undefined): GateResult {
  if (!counts) return MISSING;
  const { tests, failed, skipped } = counts;
  return result(tests > 0 && failed === 0, [
    ['Tests', 'tests', tests],
    ['Failed', 'failed', failed],
    ['Skipped', 'skipped', skipped],
  ]);
}

export function e2eGate(passes: readonly (Counts | undefined)[]): GateResult {
  const ran = passes.filter((pass) => pass !== undefined);
  // A pass that left no report did not run, and then the suite did not run whole.
  if (ran.length === 0 || ran.length !== passes.length) return MISSING;
  const { tests, failed, skipped } = sum(ran);
  return result(tests > 0 && failed === 0, [
    ['Tests', 'tests', tests],
    ['Failed', 'failed', failed],
    ['Pending', 'pending', skipped],
  ]);
}

export function visualGate(
  counts: Counts | undefined,
  pictures: readonly { problem?: string | undefined }[] | undefined,
): GateResult {
  if (!counts || !pictures) return MISSING;
  const different = pictures.filter(({ problem }) => problem !== undefined).length;
  return result(allPassed(counts) && pictures.length > 0 && different === 0, [
    ['Screenshots', 'screenshots', pictures.length],
    ['Different', 'different', different],
  ]);
}

export function a11yGate(
  counts: Counts | undefined,
  audits:
    | readonly {
        route: string;
        state: string;
        violations: readonly unknown[];
        undecided?: readonly unknown[] | undefined;
      }[]
    | undefined,
): GateResult {
  if (!counts || !audits) return MISSING;
  // A control puts a fault into a page to see the gate refuse it: what it finds is not the site's.
  const audited = audits.filter(({ state }) => state !== 'control');
  const pages = new Set(audited.map(({ route }) => route)).size;
  // A check that axe could not decide was not made, and that is not a pass.
  const violations = audited.reduce(
    (total, audit) => total + audit.violations.length + (audit.undecided?.length ?? 0),
    0,
  );
  return result(allPassed(counts) && pages > 0 && violations === 0, [
    ['Pages', 'pages', pages],
    ['Violations', 'violations', violations],
  ]);
}

export function smokeGate(
  counts: Counts | undefined,
  visits: readonly { route: string }[] | undefined,
): GateResult {
  if (!counts || !visits) return MISSING;
  const pages = new Set(visits.map(({ route }) => route)).size;
  return result(allPassed(counts) && pages > 0, [
    ['Pages', 'pages', pages],
    ['Errors', 'errors', counts.failed],
  ]);
}

export function linksGate(
  report:
    | { linksChecked: number; broken: readonly unknown[]; placeholders: readonly unknown[] }
    | undefined,
): GateResult {
  if (!report) return MISSING;
  const { linksChecked, broken, placeholders } = report;
  const measures: Measure[] = [
    ['Links checked', 'linksChecked', linksChecked],
    ['Broken', 'broken', broken.length],
  ];
  // Only a run with the flag has any, and then the row says so.
  if (placeholders.length > 0) {
    measures.push(['Let through as placeholders', 'placeholders', placeholders.length]);
  }
  return result(linksChecked > 0 && broken.length === 0, measures);
}

export function privacyGate(
  report:
    | {
        filesScanned: number;
        withMetadata: readonly unknown[];
        unknown: readonly unknown[];
        unreadable: readonly unknown[];
      }
    | undefined,
): GateResult {
  if (!report) return MISSING;
  const { filesScanned, withMetadata, unknown, unreadable } = report;
  const clean = withMetadata.length === 0 && unknown.length === 0 && unreadable.length === 0;
  return result(filesScanned > 0 && clean, [
    ['Files scanned', 'filesScanned', filesScanned],
    ['With metadata', 'withMetadata', withMetadata.length],
  ]);
}

export interface MeasuredPage {
  readonly path: string;
  readonly performance: number; // the median run's score, from 0 to 1
  readonly layoutShift: number;
}

export function lighthouseGate(
  measured: readonly MeasuredPage[] | undefined,
  failedAssertions: number | undefined,
): GateResult {
  if (!measured || failedAssertions === undefined) return MISSING;
  // With no page there is no lowest score, and the gate has failed anyway.
  const lowest = measured.length === 0 ? 0 : Math.min(...measured.map((page) => page.performance));
  const largest = Math.max(0, ...measured.map((page) => page.layoutShift));
  return result(measured.length > 0 && failedAssertions === 0, [
    ['Pages', 'pages', measured.length],
    ['Lowest performance', 'lowestPerformance', Math.round(lowest * 100)],
    ['Largest layout shift', 'largestLayoutShift', Math.round(largest * 100) / 100],
  ]);
}

export function containerGate(counts: Counts | undefined): GateResult {
  if (!counts) return MISSING;
  const { tests, failed } = counts;
  // A skipped check is no failure: a run with TARGET_URL skips those that look inside the container.
  return result(tests > 0 && failed === 0, [
    ['Checks', 'checks', tests],
    ['Failed', 'failed', failed],
  ]);
}

export function placeholdersGate(report: PlaceholderReport | undefined): GateResult {
  if (!report) return MISSING;
  const placeholders = placeholderCount(report);
  return result(report.pagesRead > 0 && placeholders === 0, [
    ['Pages read', 'pagesRead', report.pagesRead],
    ['Placeholders', 'placeholders', placeholders],
  ]);
}
