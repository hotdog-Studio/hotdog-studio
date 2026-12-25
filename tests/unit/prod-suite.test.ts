import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Candidate } from '../../scripts/prod/candidate';
import { candidateEnv, runNode } from '../../scripts/prod/stages';
import {
  exitCode,
  runStages,
  summaryLine,
  type Stage,
  type SuiteDeps,
} from '../../scripts/prod/suite';

const CANDIDATE: Candidate = { url: 'http://127.0.0.1:8088', containerId: 'c0ffee' };

/** A run of stages that each end as `results` says, which writes down everything that happens to it. */
function recorded(
  results: Record<string, string | undefined | Error>,
  interrupted = new AbortController(),
) {
  const log: string[] = [];
  const stages: Stage[] = Object.entries(results).map(([name, result]) => ({
    name,
    reports: [`reports/${name}`],
    run: async (candidate) => {
      log.push(`${name} against ${candidate.url}`);
      if (result instanceof Error) throw result;
      return result;
    },
  }));
  const deps: SuiteDeps = {
    start: async () => {
      log.push('start');
      return { candidate: CANDIDATE, stop: async () => void log.push('stop') };
    },
    clearReports: (paths) => void log.push(`clear ${paths.join(' ')}`),
  };
  return { log, interrupted, run: () => runStages(stages, deps, interrupted.signal) };
}

describe('runStages', () => {
  it('clears the old reports, starts one candidate, runs every stage against it in order, and removes it', async () => {
    const { log, run } = recorded({ container: undefined, later: undefined });
    const outcomes = await run();
    expect(log).toEqual([
      'clear reports/container reports/later',
      'start',
      'container against http://127.0.0.1:8088',
      'later against http://127.0.0.1:8088',
      'stop',
    ]);
    expect([outcomes.map(({ stage, problem }) => [stage, problem]), exitCode(outcomes)]).toEqual([
      [
        ['container', undefined],
        ['later', undefined],
      ],
      0,
    ]);
  });

  it('a stage that fails, or cannot run at all, costs the later ones nothing, and the candidate is still removed', async () => {
    const { log, run } = recorded({
      first: 'exited with code 1',
      second: new Error('no browser'),
      third: undefined,
    });
    const outcomes = await run();
    expect(outcomes.map(({ problem }) => problem)).toEqual([
      'exited with code 1',
      'did not run: no browser',
      undefined,
    ]);
    expect([log.at(-1), exitCode(outcomes)]).toEqual(['stop', 1]);
  });

  it('a run that is interrupted starts no further stage, says so of each, and still removes the candidate', async () => {
    const { log, interrupted, run } = recorded({ first: undefined, second: undefined });
    interrupted.abort();
    const outcomes = await run();
    expect(outcomes.map(({ problem }) => problem)).toEqual([
      'did not run: the run was interrupted',
      'did not run: the run was interrupted',
    ]);
    expect([log, exitCode(outcomes)]).toEqual([
      ['clear reports/first reports/second', 'start', 'stop'],
      1,
    ]);
  });
});

describe('the outcome', () => {
  it('a run with no stage in it is not a pass', () => {
    expect(exitCode([])).toBe(1);
  });

  it('a summary line names the stage, how it went and how long it took', () => {
    expect(summaryLine({ stage: 'container', seconds: 1.84, problem: undefined })).toBe(
      'container     passed (1.8 s)',
    );
    expect(summaryLine({ stage: 'container', seconds: 2, problem: 'exited with code 1' })).toBe(
      'container     FAILED (2.0 s): exited with code 1',
    );
  });
});

describe('candidateEnv', () => {
  it("a stage's process is told where the site is, and which container it is or that there is none", () => {
    expect(candidateEnv(CANDIDATE)).toEqual({
      CANDIDATE_URL: 'http://127.0.0.1:8088',
      CANDIDATE_CONTAINER: 'c0ffee',
    });
    // Empty, not left out: a value from the caller's own environment must not survive.
    expect(candidateEnv({ url: 'https://hotdog.studio', containerId: undefined })).toEqual({
      CANDIDATE_URL: 'https://hotdog.studio',
      CANDIDATE_CONTAINER: '',
    });
  });
});

describe('runNode', () => {
  let folder = '';
  let program = '';
  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), 'prod-stage-'));
    program = join(folder, 'program.cjs');
    // Exits 0 only when its environment says what its two arguments say.
    writeFileSync(
      program,
      'const [url, id] = process.argv.slice(2);\n' +
        'const { CANDIDATE_URL, CANDIDATE_CONTAINER } = process.env;\n' +
        'process.exit(CANDIDATE_URL === url && CANDIDATE_CONTAINER === id ? 0 : 3);\n',
    );
  });
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  const run = (args: string[], signal = new AbortController().signal) =>
    runNode(program, args, CANDIDATE, signal);

  it('tells the program where the site is, and says how it ended', async () => {
    expect(await run([CANDIDATE.url, 'c0ffee'])).toBeUndefined();
    expect(await run([CANDIDATE.url, 'another'])).toBe('exited with code 3');
  });

  it('stops the program, and rejects, when the run is interrupted', async () => {
    await expect(run([CANDIDATE.url, 'c0ffee'], AbortSignal.abort())).rejects.toThrow('aborted');
  });
});
