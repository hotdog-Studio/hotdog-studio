import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { descendants, problemOf, runProgram } from '../../scripts/prod/program';

const alive = (pid: number | undefined): boolean => {
  if (pid === undefined || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};

describe('descendants', () => {
  it('lists a process and everything below it, parents first, and nothing beside it', () => {
    const listing = [
      '  1     0',
      ' 10     1',
      ' 11    10',
      ' 12    10',
      ' 13    11',
      ' 20     1',
      ' 21    20',
      'no line',
      '',
    ].join('\n');
    expect(descendants(10, listing)).toEqual([10, 11, 12, 13]);
    expect(descendants(99, listing)).toEqual([99]);
  });
});

describe('problemOf', () => {
  it('names the signal that ended a program, or its exit code, and says nothing of a clean exit', () => {
    expect([
      problemOf({ code: 0, signal: null }),
      problemOf({ code: 3, signal: null }),
      problemOf({ code: null, signal: 'SIGKILL' }),
    ]).toEqual([undefined, 'exited with code 3', 'was ended by SIGKILL']);
  });
});

describe('runProgram', () => {
  let folder = '';
  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), 'prod-program-'));
    // A child that will not go when it is asked, and a parent that starts it and writes down both pids.
    writeFileSync(
      join(folder, 'child.cjs'),
      "process.on('SIGTERM', () => {});\nsetInterval(() => {}, 1000);\n",
    );
    writeFileSync(
      join(folder, 'parent.cjs'),
      "const { spawn } = require('node:child_process');\n" +
        'const [pids, where] = process.argv.slice(2);\n' +
        "const options = { stdio: 'ignore', detached: where === 'apart', windowsHide: true };\n" +
        "const child = spawn(process.execPath, [require('node:path').join(__dirname, 'child.cjs')], options);\n" +
        "require('node:fs').writeFileSync(pids, process.pid + ' ' + child.pid);\n" +
        'setInterval(() => {}, 1000);\n',
    );
  });
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  const run = (args: string[], interrupted = new AbortController().signal) =>
    runProgram(process.execPath, args, { env: process.env, interrupted, graceMs: 200 });

  it('says how a program ended', async () => {
    expect(await run(['-e', 'process.exit(0)'])).toEqual({ code: 0, signal: null });
    expect(problemOf(await run(['-e', 'process.exit(3)']))).toBe('exited with code 3');
  });

  it('rejects when the program cannot be started at all', async () => {
    const starting = runProgram(join(folder, 'no-such-program'), [], {
      env: process.env,
      interrupted: new AbortController().signal,
    });
    await expect(starting).rejects.toThrow('ENOENT');
  });

  it.each([
    ["in the program's own group", 'together'],
    ['in a session of its own, as Lighthouse starts Chrome', 'apart'],
  ])(
    'ends the program and a child %s, though the child ignores a polite request, and resolves only once both have gone',
    async (_where, where) => {
      const pids = join(folder, `pids-${where}`);
      const interrupted = new AbortController();
      const running = run([join(folder, 'parent.cjs'), pids, where], interrupted.signal);
      const [parent, child] = await vi.waitFor(() => {
        const both = (existsSync(pids) ? readFileSync(pids, 'utf8') : '').split(' ').map(Number);
        expect(both).toHaveLength(2);
        return both;
      }, 10_000);
      expect([alive(parent), alive(child)]).toEqual([true, true]);
      interrupted.abort();
      expect(problemOf(await running)).toBeDefined();
      expect([alive(parent), alive(child)]).toEqual([false, false]);
    },
  );

  it('ends at once a program that the interruption came before', async () => {
    const started = Date.now();
    expect(
      problemOf(await run(['-e', 'setInterval(() => {}, 1000)'], AbortSignal.abort())),
    ).toBeDefined();
    expect(Date.now() - started).toBeLessThan(5000);
  });
});

describe('runProgram, with patience for a program that removes what it made', () => {
  let folder = '';
  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), 'prod-patience-'));
    // A program that says when it is ready, and finishes as its last argument says: 300 ms after it
    // is asked, 300 ms after it started, or never. Or it starts one that finishes when asked, and
    // itself goes the moment a signal comes, as npm does with the script it runs.
    writeFileSync(
      join(folder, 'program.cjs'),
      "const { writeFileSync } = require('node:fs');\n" +
        'const [ready, done, how] = process.argv.slice(2);\n' +
        "const finish = () => setTimeout(() => (writeFileSync(done, 'done'), process.exit(0)), 300);\n" +
        "if (how === 'through-a-parent') {\n" +
        "  require('node:child_process').spawn(process.execPath, [__filename, ready, done, 'when-asked'], { stdio: 'ignore' });\n" +
        '} else {\n' +
        "  if (how === 'when-asked') process.once('SIGTERM', finish);\n" +
        "  else process.on('SIGTERM', () => {});\n" +
        "  if (how === 'by-itself') finish();\n" +
        "  writeFileSync(ready, 'ready');\n" +
        '}\n' +
        'setInterval(() => {}, 1000);\n',
    );
  });
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  const interrupt = async (how: string, patienceMs: number) => {
    const [ready, done] = [join(folder, `ready-${how}`), join(folder, `done-${how}`)];
    const interrupted = new AbortController();
    const running = runProgram(process.execPath, [join(folder, 'program.cjs'), ready, done, how], {
      env: process.env,
      interrupted: interrupted.signal,
      graceMs: 200,
      patienceMs,
    });
    await vi.waitFor(() => expect(existsSync(ready)).toBe(true), 10_000);
    const asked = Date.now();
    interrupted.abort();
    return { ending: await running, finished: existsSync(done), tookMs: Date.now() - asked };
  };

  // The program listens once, as the harness does: a second signal would be its end.
  it.skipIf(process.platform === 'win32')(
    'asks the program once, and lets it finish what it has to',
    async () => {
      expect(await interrupt('when-asked', 10_000)).toMatchObject({
        ending: { code: 0, signal: null },
        finished: true,
      });
    },
  );

  // `npm run` goes at the signal, and the script it ran is still removing what it made.
  it.skipIf(process.platform === 'win32')(
    'waits for what the program started to finish too, when the program itself goes at once',
    async () => {
      expect(await interrupt('through-a-parent', 10_000)).toMatchObject({
        ending: { code: null, signal: 'SIGTERM' },
        finished: true,
      });
    },
  );

  // All there is on Windows, where nothing can be sent: a Ctrl-C in the console reaches the program itself.
  it('ends nothing while the patience lasts', async () => {
    expect(await interrupt('by-itself', 10_000)).toMatchObject({
      ending: { code: 0, signal: null },
      finished: true,
    });
  });

  it('ends a program that is still there when the patience has run out', async () => {
    const { ending, finished, tookMs } = await interrupt('never', 300);
    expect([problemOf(ending) !== undefined, finished]).toEqual([true, false]);
    expect(tookMs).toBeGreaterThan(250);
  });
});
