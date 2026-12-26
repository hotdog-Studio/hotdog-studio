// `npm run test:unit`: Vitest, named as the disk spells it, with whatever arguments were given.
// scripts/checkout.ts says why it is not left to npm to find.
import { spawnSync } from 'node:child_process';
import { inCheckout } from '../checkout';

const vitest = inCheckout('node_modules/vitest/vitest.mjs');
const { status, signal, error } = spawnSync(
  process.execPath,
  [vitest, 'run', ...process.argv.slice(2)],
  { stdio: 'inherit' },
);
if (error) console.error(`Could not start Vitest: ${error.message}`);
else if (signal !== null) console.error(`Vitest was ended by ${signal}`);
// No status is left where Vitest did not start or was ended by a signal.
process.exitCode = status ?? 1;
