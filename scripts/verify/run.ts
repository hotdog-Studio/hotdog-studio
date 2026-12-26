// `npm run verify` (spec §9, design §6.8): every step of the CI contract after the install, in
// order, on this machine. It stops at the first step that fails. Needs Docker.
import { rmSync } from 'node:fs';
import { PLACEHOLDERS_ALLOWED } from '../quality/summarise';
import { problemOf, runProgram } from '../prod/program';
import { releaseImage } from '../image/tag';
import { verifyEnv, verifySteps } from './steps';

/**
 * How long a step that was interrupted is given to remove what it made: the harness its candidate,
 * the visual gate its container in the CI image.
 */
const STEP_PATIENCE_MS = 30_000;

async function run(): Promise<number> {
  const options = process.argv.slice(2);
  if (options.some((option) => option !== '--allow-placeholders')) {
    throw new Error('Usage: npm run verify [-- --allow-placeholders]');
  }
  const allowPlaceholders = options.includes('--allow-placeholders');
  // npm's own program, as the `npm run` that started this names it: Node runs it with no shell.
  const npm = process.env['npm_execpath'];
  if (!npm) throw new Error('Start this with `npm run verify`: it runs its steps through npm');
  const { env, notice } = verifyEnv(process.env, { allowPlaceholders });

  // One interruption asks the step that is running to go, and ends whatever is left of it.
  const interrupted = new AbortController();
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
    process.once(signal, () => interrupted.abort());
  }

  const loud = (lines: readonly string[]): void => {
    if (lines.length === 0) return;
    console.log(`\n${'='.repeat(100)}\n${lines.join('\n')}\n${'='.repeat(100)}\n`);
  };
  loud(notice);
  if (allowPlaceholders) loud(PLACEHOLDERS_ALLOWED);

  // A report of an earlier run must not stand in for a gate that this run did not reach.
  rmSync('reports', { recursive: true, force: true });

  for (const { script, args, mayFail } of verifySteps({ allowPlaceholders })) {
    const command = ['run', script, ...(args.length > 0 ? ['--', ...args] : [])];
    console.log(`\n> npm ${command.join(' ')}`);
    const ending = await runProgram(process.execPath, [npm, ...command], {
      env,
      interrupted: interrupted.signal,
      patienceMs: STEP_PATIENCE_MS,
    });
    if (interrupted.signal.aborted) {
      console.error(`\nverify was interrupted during \`npm run ${script}\``);
      return 1;
    }
    const problem = problemOf(ending);
    if (problem === undefined) continue;
    if (mayFail) {
      console.log(
        `\n\`npm run ${script}\` ${problem}, and --allow-placeholders lets the run carry on`,
      );
      continue;
    }
    console.error(`\nverify stopped: \`npm run ${script}\` ${problem}`);
    return 1;
  }

  loud(notice);
  if (allowPlaceholders) loud(PLACEHOLDERS_ALLOWED);
  console.log(
    `verify passed. The image it made is ${releaseImage(process.env, allowPlaceholders)}`,
  );
  return 0;
}

try {
  process.exitCode = await run();
} catch (error) {
  // The message says what to change. A stack would only bury it.
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
