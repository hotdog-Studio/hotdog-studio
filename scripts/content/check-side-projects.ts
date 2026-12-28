import { modePaths, resolveSiteMode } from '../../src/lib/site-mode';
import { checkProductDirectories } from './product-rules';

// A side project's page is built as a product's is, so it follows the product rules. The
// directories are the CLI arguments, or the current mode's side projects when there are none.
const args = process.argv.slice(2);
const dirs =
  args.length > 0
    ? args
    : [`${modePaths[resolveSiteMode(process.env.SITE_MODE)].contentDir}/side-projects`];

const { scanned, published, errors } = await checkProductDirectories(dirs, 'side project');

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log(`check-side-projects: ${scanned} files, ${published} published, OK`);
}
