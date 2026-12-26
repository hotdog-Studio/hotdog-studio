// `npm run test:release`: the release image, started as the site is deployed, asked for what it has
// over the candidate, and removed afterwards.
import { releaseImage } from '../image/tag';
import { allowsPlaceholders, runHarness } from './harness';
import { releaseStages } from './stages';

const USAGE =
  'Usage: npm run test:release [-- --allow-placeholders]. TARGET_URL or CANDIDATE_NETWORK, in the environment, says what it tests';

try {
  const allowPlaceholders = allowsPlaceholders(process.argv.slice(2), USAGE);
  process.exitCode = await runHarness({
    image: releaseImage(process.env, allowPlaceholders),
    stages: releaseStages(),
  });
} catch (error) {
  // The message says what to change. A stack would only bury it.
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
