// What `npm run verify` runs, in order, and the environment it runs it in (spec §9, design §6.8).
import { resolve } from 'node:path';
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
 * True of a PHOTOS_DIR that leads to the fixture photos of this checkout, however it is spelt. A
 * copy of them somewhere else reads like any other folder.
 */
function namesFixturePhotos(photosDir: string): boolean {
  const spelt = (path: string): string => {
    const whole = resolve(path.replaceAll('\\', '/'));
    return process.platform === 'win32' ? whole.toLowerCase() : whole;
  };
  return spelt(photosDir) === spelt(FIXTURE_PHOTOS);
}

/**
 * The environment of every step, and what is to be said loudly about it. With no PHOTOS_DIR the
 * real site is built with the fixture photos, except by the build that would be tagged `latest`.
 * What a later step would refuse, or would test in place of this run's images, is refused here.
 */
export function verifyEnv(
  env: NodeJS.ProcessEnv,
  options: { allowPlaceholders: boolean },
): { env: NodeJS.ProcessEnv; notice: string[] } {
  // Throws for a BUILD_NUMBER that no image can be named after.
  const { version } = buildIdentity(env);
  // A CI server can export a variable empty, so a blank one counts as absent.
  const deployedSite = env['TARGET_URL']?.trim();
  if (deployedSite) {
    throw new Error(
      `TARGET_URL is "${deployedSite}", so the gates would test that site and not the images that this run builds. Clear it first: \`Remove-Item Env:TARGET_URL\` in PowerShell, \`unset TARGET_URL\` in a POSIX shell`,
    );
  }
  const quiet = { ...env, ...NO_TELEMETRY };
  const photosDir = env['PHOTOS_DIR']?.trim();
  const latest = releaseTags(env, options.allowPlaceholders).includes(`${IMAGE_NAME}:latest`);
  if (latest && (!photosDir || namesFixturePhotos(photosDir))) {
    const photos = photosDir ? `PHOTOS_DIR is "${photosDir}"` : 'no PHOTOS_DIR is set';
    throw new Error(
      `BUILD_NUMBER is "${version}" and ${photos}. A build with a number is tagged latest, and latest never holds the fixture photos: set PHOTOS_DIR to your own photos, or leave BUILD_NUMBER unset`,
    );
  }
  if (photosDir) return { env: quiet, notice: [] };
  return {
    env: { ...quiet, PHOTOS_DIR: FIXTURE_PHOTOS },
    notice: [
      `NO PHOTOS_DIR IS SET, SO THIS RUN BUILDS THE REAL SITE WITH THE FIXTURE PHOTOS.`,
      `The albums in the image it makes are made-up pictures from ${FIXTURE_PHOTOS}: it is not one to deploy.`,
    ],
  };
}
