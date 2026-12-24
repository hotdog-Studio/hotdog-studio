import { describe, expect, it } from 'vitest';
import { UsageError, parseArgs, type RunArgs } from '../../scripts/e2e/args';
import { PASSES } from '../../scripts/e2e/passes';

const names = (args: RunArgs) => args.passes.map((pass) => pass.name);

describe('parseArgs', () => {
  it('runs every pass, in table order, when given nothing', () => {
    expect(parseArgs([])).toEqual({ open: false, passes: PASSES, spec: undefined });
    expect(names(parseArgs([]))).toEqual(['chrome', 'firefox', 'chrome-phone', 'webkit']);
  });

  it('--pass picks passes, in table order however they are given', () => {
    expect(names(parseArgs(['--pass', 'webkit', '--pass=chrome']))).toEqual(['chrome', 'webkit']);
    expect(names(parseArgs(['--pass', 'chrome', '--pass', 'chrome']))).toEqual(['chrome']);
  });

  it('--spec narrows the specs', () => {
    expect(parseArgs(['--spec', 'cypress/e2e/home.cy.ts']).spec).toBe('cypress/e2e/home.cy.ts');
    expect(parseArgs(['--spec=cypress/e2e/home.cy.ts']).spec).toBe('cypress/e2e/home.cy.ts');
  });

  it('--open opens the interactive runner', () => {
    expect(parseArgs(['--open'])).toEqual({ open: true, passes: PASSES, spec: undefined });
  });

  it.each([
    [['--pass', 'safari']],
    [['--pass']],
    [['--pass', '--spec']],
    [['--spec']],
    [['--browser', 'chrome']],
    [['chrome']],
    [['--open', '--pass', 'chrome']],
    [['--open', '--spec', 'cypress/e2e/home.cy.ts']],
  ])('refuses %j and names the passes', (argv) => {
    expect(() => parseArgs(argv)).toThrow(UsageError);
    expect(() => parseArgs(argv)).toThrow(/chrome, firefox, chrome-phone, webkit/);
  });
});
