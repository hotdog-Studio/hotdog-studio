// `npm run github:release`: publishes the GitHub release of VERSION with the reports of this build.
// The Jenkinsfile runs it in the CI container, after the version has been released.
//
// From the environment: VERSION (MAJOR.MINOR.PATCH), GIT_COMMIT, GITHUB_TOKEN (never printed, and
// never an argument), PREVIOUS_TAG (the tag that the version was counted from, or empty) and, for the
// guard, JENKINS_URL and BUILD_URL. From the working folder: reports/ and .commits.txt. The page of a
// release that it writes goes into .release-page.
//
// Exit codes: 0 published, 1 failed, 2 wrong use, 3 skipped (no token, or GitHub refused it).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { packWithTar } from './release-archive';
import { publishRelease } from './release-publish';

/** Where the pipeline reads the page of the release from. */
const PAGE = '.release-page';

process.exitCode = await publishRelease({
  env: process.env,
  args: process.argv.slice(2),
  fetch,
  readFile: (path) => (existsSync(path) ? readFileSync(path) : undefined),
  list: (folder) => (existsSync(folder) ? readdirSync(folder) : []),
  pack: packWithTar,
  note: (page) => writeFileSync(PAGE, `${page}\n`),
  log: (line) => console.log(line),
});
