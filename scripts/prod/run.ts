// `npm run test:prod`: the candidate, started as the site is deployed, with every stage run against
// it and removed afterwards.
import { candidateImage } from '../image/tag';
import { allowsPlaceholders, runHarness } from './harness';
import { stagesFor } from './stages';

const USAGE =
  'Usage: npm run test:prod [-- --allow-placeholders]. TARGET_URL or CANDIDATE_NETWORK, in the environment, says what it tests';

try {
  const allowPlaceholders = allowsPlaceholders(process.argv.slice(2), USAGE);
  const { code } = await runHarness({
    running: 'npm run test:prod',
    image: candidateImage(process.env),
    commands: { build: 'npm run image:candidate', rebuild: '`npm run image:candidate`' },
    stages: stagesFor({ allowPlaceholders }),
  });
  process.exitCode = code;
} catch (error) {
  // The message says what to change. A stack would only bury it.
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
