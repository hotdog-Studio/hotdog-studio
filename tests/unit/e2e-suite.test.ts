import { beforeEach, describe, expect, it } from 'vitest';
import type { PassOutcome } from '../../scripts/e2e/outcome';
import { PASSES, type Pass } from '../../scripts/e2e/passes';
import { runSuite, type SuiteDeps } from '../../scripts/e2e/suite';

let calls: string[];
beforeEach(() => {
  calls = [];
});

const green = (pass: Pass): PassOutcome => ({
  pass: pass.name,
  passed: 1,
  failed: 0,
  pending: 0,
  seconds: 1,
  failures: [],
  problem: undefined,
});

const deps: SuiteDeps = {
  async startServer() {
    calls.push('start');
    return {
      async stop() {
        calls.push('stop');
      },
    };
  },
  async runPass(pass) {
    calls.push(pass.name);
    return green(pass);
  },
};

describe('runSuite', () => {
  it('starts the server, runs every pass in order, then stops the server', async () => {
    const outcomes = await runSuite(PASSES, deps);
    expect(calls).toEqual(['start', 'chrome', 'firefox', 'chrome-phone', 'webkit', 'stop']);
    expect(outcomes.map((outcome) => outcome.pass)).toEqual([
      'chrome',
      'firefox',
      'chrome-phone',
      'webkit',
    ]);
  });

  it('a pass that throws becomes a problem, the later passes still run, and the server is stopped', async () => {
    const outcomes = await runSuite(PASSES, {
      ...deps,
      async runPass(pass) {
        const outcome = await deps.runPass(pass);
        if (pass.name === 'firefox') throw new Error('browser crashed');
        return outcome;
      },
    });
    expect(outcomes[1]).toMatchObject({
      pass: 'firefox',
      problem: 'did not start: browser crashed',
    });
    expect(calls).toEqual(['start', 'chrome', 'firefox', 'chrome-phone', 'webkit', 'stop']);
  });

  it('runs nothing when the server does not start', async () => {
    const noBuild: SuiteDeps = {
      ...deps,
      async startServer() {
        calls.push('start');
        throw new Error('no build');
      },
    };
    await expect(runSuite(PASSES, noBuild)).rejects.toThrow('no build');
    expect(calls).toEqual(['start']);
  });
});
