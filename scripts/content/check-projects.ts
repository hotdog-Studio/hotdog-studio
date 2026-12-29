import { modePaths, resolveSiteMode } from '../../src/lib/site-mode';
import { checkProjectDirectories } from './project-rules';

// The directories are the CLI arguments, or the current mode's projects when there are none.
const args = process.argv.slice(2);
const dirs =
  args.length > 0
    ? args
    : [`${modePaths[resolveSiteMode(process.env.SITE_MODE)].contentDir}/projects`];

const { scanned, published, errors } = await checkProjectDirectories(dirs);

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log(`check-projects: ${scanned} files, ${published} published, OK`);
}
