// What `npm run verify` runs, in order, and the environment it runs it in (spec §9, design §6.8).
import { buildIdentity, IMAGE_NAME, releaseTags } from '../image/tag';

export interface Step {
  readonly script: string; // the npm script
  readonly args: readonly string[];
  readonly mayFail: boolean; // true for the one step that a run may carry on past
}

/** Steps 2 to 11 of the CI contract. Step 1, the install, is done before this can start. */
export function verifySteps(options: { allowPlaceholders: boolean }): Step[] {
  const { allowPlaceholders } = options;
  const flag = allowPlaceholders ? ['--allow-placeholders'] : [];
  const step = (script: string, args: readonly string[] = [], mayFail = false): Step => ({
    script,
    args,
    mayFail,
  });
  return [
    step('lint'),
    step('test:unit'),
    step('build:fixtures'),
    step('test:e2e'),
    step('test:visual'),
    step('build'),
    step('image:candidate'),
    step('test:prod', flag),
    // It fails for as long as there is a placeholder. The summary then says whether it was that.
    step('check:placeholders', [], allowPlaceholders),
    step('quality:summary', flag),
    step('image:release', flag),
    step('test:release', flag),
  ];
}

export const NO_TELEMETRY: Record<string, string> = {
  ASTRO_TELEMETRY_DISABLED: '1',
  CYPRESS_CRASH_REPORTS: '0',
  CYPRESS_COMMERCIAL_RECOMMENDATIONS: '0',
};

export const FIXTURE_PHOTOS = 'fixtures/photos';

/**
 * The environment of every step, and what is to be said loudly about it. With no PHOTOS_DIR the
 * real site is built with the fixture photos, except by the build that would be tagged `latest`.
 */
export function verifyEnv(
  env: NodeJS.ProcessEnv,
  options: { allowPlaceholders: boolean },
): { env: NodeJS.ProcessEnv; notice: string[] } {
  const quiet = { ...env, ...NO_TELEMETRY };
  // A CI server can export a variable empty, so a blank one counts as absent.
  if (env['PHOTOS_DIR']?.trim()) return { env: quiet, notice: [] };
  if (releaseTags(env, options.allowPlaceholders).includes(`${IMAGE_NAME}:latest`)) {
    throw new Error(
      `BUILD_NUMBER is "${buildIdentity(env).version}" and no PHOTOS_DIR is set. A build with a number is tagged latest, and latest never holds the fixture photos: set PHOTOS_DIR, or leave BUILD_NUMBER unset`,
    );
  }
  return {
    env: { ...quiet, PHOTOS_DIR: FIXTURE_PHOTOS },
    notice: [
      `NO PHOTOS_DIR IS SET, SO THIS RUN BUILDS THE REAL SITE WITH THE FIXTURE PHOTOS.`,
      `The albums in the image it makes are made-up pictures from ${FIXTURE_PHOTOS}: it is not one to deploy.`,
    ],
  };
}
