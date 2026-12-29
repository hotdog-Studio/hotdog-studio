import { modePaths, resolveSiteMode } from '../../src/lib/site-mode';
import { checkProjectDirectories } from './project-rules';

// A side quest's page is built as a project's is, so it follows the project rules. The
// directories are the CLI arguments, or the current mode's side quests when there are none.
const args = process.argv.slice(2);
const dirs =
  args.length > 0
    ? args
    : [`${modePaths[resolveSiteMode(process.env.SITE_MODE)].contentDir}/side-quests`];

const { scanned, published, errors } = await checkProjectDirectories(dirs, 'side quest');

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log(`check-side-quests: ${scanned} files, ${published} published, OK`);
}
