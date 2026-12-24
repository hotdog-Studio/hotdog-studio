// The runner's command line.
import { parseArgs as parseOptions } from 'node:util';
import { PASSES, type Pass } from './passes';

export interface RunArgs {
  readonly open: boolean;
  readonly passes: readonly Pass[];
  readonly spec: string | undefined;
}

const PASS_NAMES = PASSES.map((pass) => pass.name);

const USAGE = [
  'Usage: npm run test:e2e -- [--pass <name>]… [--spec <glob>]',
  '       npm run e2e:open',
  `Passes: ${PASS_NAMES.join(', ')}`,
].join('\n');

export class UsageError extends Error {
  constructor(reason: string) {
    super(`${reason}\n${USAGE}`);
    this.name = 'UsageError';
  }
}

function readOptions(argv: readonly string[]) {
  try {
    return parseOptions({
      args: [...argv],
      options: {
        open: { type: 'boolean' },
        pass: { type: 'string', multiple: true },
        spec: { type: 'string' },
      },
    }).values;
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}

export function parseArgs(argv: readonly string[]): RunArgs {
  const { open = false, pass: wanted, spec } = readOptions(argv);
  // The interactive runner picks its own browser and specs, so either would be silently ignored.
  if (open && (wanted !== undefined || spec !== undefined)) {
    throw new UsageError('--open goes with no other option');
  }
  const unknown = wanted?.find((name) => !PASS_NAMES.includes(name));
  if (unknown !== undefined) throw new UsageError(`Unknown pass "${unknown}"`);
  const passes =
    wanted === undefined ? PASSES : PASSES.filter((pass) => wanted.includes(pass.name));
  return { open, passes, spec };
}
