// `npm run image:candidate`: the built site in dist/, made into the candidate image.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { candidateBuildArgs, candidateImage } from './tag';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function buildArgs(): string[] {
  try {
    return candidateBuildArgs(process.env, new Date());
  } catch (error) {
    // The message says what to change. A stack would only bury it.
    fail(error instanceof Error ? error.message : String(error));
  }
}

// A build that is refused can leave dist/ with photos in it and no page.
if (!existsSync('dist/index.html')) fail('dist/ has no site in it. Run `npm run build` first');

const { status, error } = spawnSync('docker', buildArgs(), { stdio: 'inherit' });
// Without this, a machine with no `docker` command would fail with no word of why.
if (error) fail(`Docker did not start: ${error.message}`);
if (status === 0) console.log(`Built ${candidateImage(process.env)}`);
process.exitCode = status ?? 1;
