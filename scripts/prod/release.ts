// `npm run test:release`: the release image, started as the site is deployed, asked for what it has
// over the candidate, and removed afterwards. An image that passes is given its release names here.
import { releaseTags, untestedImage } from '../image/tag';
import { allowsPlaceholders, docker, runHarness } from './harness';
import { giveReleaseNames } from './release-names';
import { releaseStages } from './stages';
import { readTarget } from './target';

const USAGE =
  'Usage: npm run test:release [-- --allow-placeholders]. TARGET_URL or CANDIDATE_NETWORK, in the environment, says what it tests';

try {
  const allowPlaceholders = allowsPlaceholders(process.argv.slice(2), USAGE);
  const untested = untestedImage(process.env, allowPlaceholders);
  const { code, interrupted } = await runHarness({
    running: 'npm run test:release',
    image: untested,
    // The release image is built on the candidate, and `dist/` is in the candidate.
    commands: {
      build: 'npm run image:release',
      rebuild: '`npm run image:candidate`, the gates and `npm run image:release`',
    },
    stages: releaseStages(),
  });
  const named = await giveReleaseNames(
    {
      untested,
      names: releaseTags(process.env, allowPlaceholders),
      passed: code === 0,
      interrupted: interrupted.aborted,
      deployedSite: readTarget(process.env).kind === 'url',
    },
    docker,
  );
  if (named.code === 0) console.log(named.line);
  else console.error(named.line);
  process.exitCode = named.code;
} catch (error) {
  // The message says what to change. A stack would only bury it.
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
