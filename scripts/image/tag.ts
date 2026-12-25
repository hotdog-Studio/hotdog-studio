// The candidate image's name, and how it is built. `npm run image:candidate` and `npm run test:prod`
// both read the image's name here.

export const IMAGE_NAME = 'hotdog-studio';

type BuildEnv = { BUILD_NUMBER?: string | undefined; GIT_COMMIT?: string | undefined };

/**
 * The characters Docker allows in a tag, and at most 101 of them, which with `-candidate` stays
 * inside Docker's 128.
 */
const VERSION_IN_A_TAG = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}$/;

/** The build's number and commit, or `local` and `unknown`. */
export function buildIdentity(env: BuildEnv): { version: string; revision: string } {
  // A CI server can export a variable empty, so a blank one counts as absent.
  const version = env.BUILD_NUMBER?.trim() || 'local';
  if (!VERSION_IN_A_TAG.test(version)) {
    throw new Error(`BUILD_NUMBER is "${version}", which cannot be part of an image tag`);
  }
  return { version, revision: env.GIT_COMMIT?.trim() || 'unknown' };
}

/** `hotdog-studio:<version>-candidate`. */
export function candidateImage(env: BuildEnv): string {
  return `${IMAGE_NAME}:${buildIdentity(env).version}-candidate`;
}

/** The arguments of the `docker` command that builds the candidate, run from the repository root. */
export function candidateBuildArgs(env: BuildEnv): string[] {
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
    '.',
  ];
}
