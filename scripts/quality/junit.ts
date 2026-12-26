// The test cases of a JUnit file, counted, whether Vitest or Cypress wrote it.
import { DOMParser } from 'linkedom';

export interface Counts {
  readonly tests: number;
  readonly failed: number; // failed, or stopped with an error
  readonly skipped: number; // Vitest calls them skipped and Cypress pending
}

/** The test cases of one JUnit file. The totals written on its suites are not trusted: they are counted. */
export function countJUnit(xml: string): Counts {
  const document = new DOMParser().parseFromString(xml, 'text/xml');
  const cases = [...document.querySelectorAll('testcase')];
  const holding = (selector: string) =>
    cases.filter((testCase) => testCase.querySelector(selector) !== null).length;
  return { tests: cases.length, failed: holding('failure, error'), skipped: holding('skipped') };
}

export function sum(counts: readonly Counts[]): Counts {
  return counts.reduce(
    (total, { tests, failed, skipped }) => ({
      tests: total.tests + tests,
      failed: total.failed + failed,
      skipped: total.skipped + skipped,
    }),
    { tests: 0, failed: 0, skipped: 0 },
  );
}
