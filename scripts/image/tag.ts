// The names of the candidate image and of the release image, and how each is built. Every command
// that builds or starts one reads its name here.

export const IMAGE_NAME = 'hotdog-studio';

type BuildEnv = { BUILD_NUMBER?: string | undefined; GIT_COMMIT?: string | undefined };

/**
 * The characters Docker allows in a tag, and at most 101 of them, which with
 * `-placeholders-untested`, the longest of the endings, stays inside Docker's 128.
 */
const VERSION_IN_A_TAG = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}$/;
/** A version that would read as another kind of image's tag. */
const ANOTHER_KINDS_TAG = /^latest$|-(candidate|placeholders|untested)$/;

/** The build's number and commit, or `local` and `unknown`. */
export function buildIdentity(env: BuildEnv): { version: string; revision: string } {
  // A CI server can export a variable empty, so a blank one counts as absent.
  const version = env.BUILD_NUMBER?.trim() || 'local';
  if (!VERSION_IN_A_TAG.test(version)) {
    throw new Error(`BUILD_NUMBER is "${version}", which cannot be part of an image tag`);
  }
  if (ANOTHER_KINDS_TAG.test(version)) {
    throw new Error(
      `BUILD_NUMBER is "${version}", which would give one kind of image the tag of another`,
    );
  }
  return { version, revision: env.GIT_COMMIT?.trim() || 'unknown' };
}

/** `hotdog-studio:<version>-candidate`. */
export function candidateImage(env: BuildEnv): string {
  return `${IMAGE_NAME}:${buildIdentity(env).version}-candidate`;
}

/** The arguments of the `docker` command that builds the candidate, run from the repository root. */
export function candidateBuildArgs(env: BuildEnv, now: Date): string[] {
  const { version, revision } = buildIdentity(env);
  return [
    'build',
    '--file',
    'docker/Dockerfile',
    '--tag',
    candidateImage(env),
    '--build-arg',
    `VERSION=${version}`,
    '--build-arg',
    `REVISION=${revision}`,
    '--build-arg',
    `CREATED=${now.toISOString()}`,
    '.',
  ];
}

/** A number, or a version `MAJOR.MINOR.PATCH` as a release has one. */
const NUMBER_OR_VERSION = /^\d+(\.\d+\.\d+)?$/;

/**
 * Whether a run that passes gives `latest` too. `latest` is what the compose file runs when no tag
 * is set, so only a build with a number or a version moves it, and none that was given
 * `--allow-placeholders`.
 */
export function movesLatest(env: BuildEnv, allowPlaceholders: boolean): boolean {
  return !allowPlaceholders && NUMBER_OR_VERSION.test(buildIdentity(env).version);
}

/**
 * `hotdog-studio:<version>`, and `latest` where `movesLatest` says so, for a run that passed. With
 * `--allow-placeholders`, `hotdog-studio:<version>-placeholders` alone, whether or not there was a
 * placeholder to let through.
 */
export function releaseTags(env: BuildEnv, allowPlaceholders: boolean): [string, ...string[]] {
  const { version } = buildIdentity(env);
  if (allowPlaceholders) return [`${IMAGE_NAME}:${version}-placeholders`];
  const latest = movesLatest(env, allowPlaceholders) ? [`${IMAGE_NAME}:latest`] : [];
  return [`${IMAGE_NAME}:${version}`, ...latest];
}

/** The first of the tags: the release image's own name, once it has passed its test. */
export function releaseImage(env: BuildEnv, allowPlaceholders: boolean): string {
  return releaseTags(env, allowPlaceholders)[0];
}

/**
 * The one name of a release image that is built and not yet tested. `npm run test:release` starts it
 * by this name, and gives it `releaseTags` when it has passed.
 */
export function untestedImage(env: BuildEnv, allowPlaceholders: boolean): string {
  return `${releaseImage(env, allowPlaceholders)}-untested`;
}

/** The arguments of the `docker` command that builds the release image, run from the root. */
export function releaseBuildArgs(env: BuildEnv, allowPlaceholders: boolean): string[] {
  return [
    'build',
    '--file',
    'docker/Dockerfile.release',
    '--tag',
    untestedImage(env, allowPlaceholders),
    '--build-arg',
    `CANDIDATE=${candidateImage(env)}`,
    // The whole context: the folder that holds the summary and nothing else.
    'reports/quality',
  ];
}
