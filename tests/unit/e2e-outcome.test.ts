import { describe, expect, it } from 'vitest';
import { exitCode, summaryLine, toOutcome, type RunResult } from '../../scripts/e2e/outcome';
import { PASSES, type Pass } from '../../scripts/e2e/passes';

function passNamed(name: string): Pass {
  const pass = PASSES.find((candidate) => candidate.name === name);
  if (!pass) throw new Error(`No pass is named ${name}`);
  return pass;
}

const desktop = passNamed('chrome');
const phone = passNamed('chrome-phone');

const result = (overrides: Partial<RunResult> = {}): RunResult => ({
  totalPassed: 66,
  totalFailed: 0,
  totalPending: 0,
  totalSkipped: 0,
  totalDuration: 41_500,
  config: { viewportWidth: 1280, viewportHeight: 720 },
  runs: [],
  ...overrides,
});

describe('toOutcome', () => {
  it('a green pass has no problem', () => {
    expect(toOutcome(desktop, result())).toEqual({
      pass: 'chrome',
      passed: 66,
      failed: 0,
      pending: 0,
      seconds: 41.5,
      failures: [],
      problem: undefined,
    });
  });

  it('a failed test is a problem, and is listed with its spec, title and error', () => {
    const outcome = toOutcome(
      desktop,
      result({
        totalPassed: 65,
        totalFailed: 1,
        runs: [
          {
            // Cypress reports the path as the operating system writes it.
            spec: { relative: 'cypress\\e2e\\home.cy.ts' },
            tests: [
              { title: ['Home', 'shows the banner'], state: 'passed', displayError: null },
              {
                title: ['Home', 'features three studies'],
                state: 'failed',
                displayError: 'AssertionError: expected 2 to equal 3\n    at Context.eval',
              },
            ],
          },
        ],
      }),
    );
    expect(outcome.problem).toBe('1 failed');
    expect(outcome.failures).toEqual([
      'cypress/e2e/home.cy.ts › Home › features three studies: AssertionError: expected 2 to equal 3',
    ]);
  });

  it('a pass that could not start is a problem', () => {
    const outcome = toOutcome(desktop, {
      status: 'failed',
      message: 'Could not find Cypress test run results',
    });
    expect(outcome.problem).toBe('did not start: Could not find Cypress test run results');
    expect(outcome.passed).toBe(0);
  });

  it.each([
    ['no tests at all', { totalPassed: 0 }],
    ['every test pending', { totalPassed: 0, totalPending: 5 }],
  ])('a pass with %s ran no tests', (_label, overrides) => {
    expect(toOutcome(desktop, result(overrides)).problem).toBe('ran no tests');
  });

  it('a pass that ran at the wrong size is a problem even when every test passed', () => {
    const atDesktopSize = result({ config: { viewportWidth: 1280, viewportHeight: 720 } });
    expect(toOutcome(phone, atDesktopSize).problem).toBe('ran at 1280×720, not 390×844');
  });

  it('tests skipped after a failed hook are a problem', () => {
    expect(toOutcome(desktop, result({ totalSkipped: 3 })).problem).toBe(
      '3 skipped after a failed hook',
    );
  });
});

describe('summaryLine', () => {
  it('the summary line names the pass, its counts and its problem', () => {
    const line = summaryLine(toOutcome(phone, result({ totalPassed: 64, totalPending: 2 })));
    expect(line).toContain('chrome-phone');
    expect(line).toContain('64 passed, 0 failed, 2 pending');
    expect(line).toContain('ran at 1280×720, not 390×844');
    expect(summaryLine(toOutcome(desktop, result()))).not.toContain('ran at');
  });
});

describe('exitCode', () => {
  it('the run fails if any pass has a problem, or if there were no passes', () => {
    const green = toOutcome(desktop, result());
    expect(exitCode([green, green])).toBe(0);
    expect(exitCode([green, toOutcome(phone, result({ totalFailed: 1 }))])).toBe(1);
    expect(exitCode([])).toBe(1);
  });
});
