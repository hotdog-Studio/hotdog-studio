import { describe, expect, it } from 'vitest';
import { exitCode, summaryLine, toOutcome, type RunResult } from '../../scripts/e2e/outcome';
import { PASSES, type Pass } from '../../scripts/e2e/passes';

function passNamed(name: string): Pass {
  const pass = PASSES.find((candidate) => candidate.name === name);
  if (!pass) throw new Error(`No pass is named ${name}`);
  return pass;
}

const desktop = passNamed('chrome');
const firefox = passNamed('firefox');
const phone = passNamed('chrome-phone');
const webkit = passNamed('webkit');

// What Cypress reports of a pass that ran as the runner told it to.
const config: RunResult['config'] = {
  baseUrl: 'http://127.0.0.1:4321',
  retries: 0,
  viewportWidth: 1280,
  viewportHeight: 720,
};

const result = (overrides: Partial<RunResult> = {}): RunResult => ({
  totalPassed: 66,
  totalFailed: 0,
  totalPending: 0,
  totalSkipped: 0,
  totalDuration: 41_500,
  config,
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
    expect(toOutcome(phone, result()).problem).toBe('ran at 1280×720, not 390×844');
  });

  it('tests skipped after a failed hook are a problem', () => {
    expect(toOutcome(desktop, result({ totalSkipped: 3 })).problem).toBe(
      '3 skipped after a failed hook',
    );
  });

  it('a failed hook is reported with the tests it cost', () => {
    const failedHook = result({ totalPassed: 61, totalFailed: 1, totalSkipped: 4 });
    expect(toOutcome(desktop, failedHook).problem).toBe('1 failed; 4 skipped after a failed hook');
  });

  it.each([
    ['another address', 'http://localhost:4399', 'http://localhost:4399'],
    ['no address', null, 'no base URL'],
  ])('a pass that ran against %s is a problem', (_label, baseUrl, printed) => {
    expect(toOutcome(desktop, result({ config: { ...config, baseUrl } })).problem).toBe(
      `ran against ${printed}, not the fixture build at http://127.0.0.1:4321`,
    );
  });

  it.each([
    [2, '2'],
    [{ runMode: 2, openMode: 0 }, '{"runMode":2,"openMode":0}'],
  ])('a pass that ran with retries set to %j is a problem', (retries, printed) => {
    expect(toOutcome(desktop, result({ config: { ...config, retries } })).problem).toBe(
      `ran with retries set to ${printed}, not 0`,
    );
  });

  it.each([0, null, undefined, { runMode: 0, openMode: 0 }, { openMode: 2 }, { runMode: null }])(
    'retries set to %j are off',
    (retries) => {
      expect(
        toOutcome(desktop, result({ config: { ...config, retries } })).problem,
      ).toBeUndefined();
    },
  );

  it('a run of the whole suite is held to the number of tests its pass leaves pending', () => {
    const onePending = result({ totalPassed: 65, totalPending: 1 });
    expect(toOutcome(firefox, onePending, { wholeSuite: true }).problem).toBe('1 pending, not 11');
    // One spec has a number of its own, which the pass does not know.
    expect(toOutcome(firefox, onePending).problem).toBeUndefined();
    const sixteenPending = result({ totalPassed: 55, totalPending: 16 });
    expect(toOutcome(webkit, sixteenPending, { wholeSuite: true }).problem).toBeUndefined();
  });

  it('a whole suite in which every test was pending says both things', () => {
    const allPending = result({ totalPassed: 0, totalPending: 5 });
    expect(toOutcome(desktop, allPending, { wholeSuite: true }).problem).toBe(
      '5 pending, not 0; ran no tests',
    );
  });

  it('every problem is listed: first how the pass ran, then what its tests did', () => {
    const wrongInEveryWay = result({
      config: {
        baseUrl: 'http://localhost:4399',
        retries: 2,
        viewportWidth: 1280,
        viewportHeight: 720,
      },
      totalPassed: 63,
      totalFailed: 3,
    });
    expect(toOutcome(phone, wrongInEveryWay).problem).toBe(
      'ran against http://localhost:4399, not the fixture build at http://127.0.0.1:4321; ran at 1280×720, not 390×844; ran with retries set to 2, not 0; 3 failed',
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
