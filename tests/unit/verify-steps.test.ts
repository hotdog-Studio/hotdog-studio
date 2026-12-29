import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { verifyEnv, verifySteps } from '../../scripts/verify/steps';

const scripts = Object.keys(
  (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts,
);
const line = ({ script, args }: { script: string; args: readonly string[] }) =>
  [script, ...args].join(' ');

describe('the steps of verify', () => {
  it('are steps 2 to 11 of the CI contract in order, with visual regression after the browser suite and the placeholder gate before the summary', () => {
    expect(verifySteps({ allowPlaceholders: false }).map(line)).toEqual([
      'lint',
      'test:unit',
      'build:fixtures',
      'test:e2e',
      'test:visual',
      'build',
      'image:candidate',
      'test:prod',
      'check:placeholders',
      'quality:summary',
      'image:release',
      'test:release',
    ]);
  });

  it('each is a script of package.json, and none may fail', () => {
    const steps = verifySteps({ allowPlaceholders: false });
    for (const { script } of steps) expect(scripts, script).toContain(script);
    expect(steps.filter(({ mayFail }) => mayFail)).toEqual([]);
  });

  it('with the flag, hands it to the four steps that take it, and lets the placeholder gate alone fail', () => {
    const steps = verifySteps({ allowPlaceholders: true });
    expect(steps.filter(({ args }) => args.length > 0).map(line)).toEqual([
      'test:prod --allow-placeholders',
      'quality:summary --allow-placeholders',
      'image:release --allow-placeholders',
      'test:release --allow-placeholders',
    ]);
    expect(steps.filter(({ mayFail }) => mayFail).map(({ script }) => script)).toEqual([
      'check:placeholders',
    ]);
  });
});

describe('the environment of verify', () => {
  it('builds with the fixture photos when no PHOTOS_DIR is set, and says so loudly', () => {
    for (const env of [
      {},
      { PHOTOS_DIR: '' },
      { PHOTOS_DIR: '  ' },
      { BUILD_NUMBER: 'gates-42' },
    ]) {
      const { env: made, notice } = verifyEnv(env, { allowPlaceholders: false });
      expect(made['PHOTOS_DIR']).toBe('fixtures/photos');
      expect(notice.join(' ')).toMatch(
        /^NO PHOTOS_DIR IS SET.*fixtures\/photos.*not one to deploy/,
      );
    }
  });

  it('keeps a PHOTOS_DIR that is set, and then has nothing to say', () => {
    expect(
      verifyEnv({ PHOTOS_DIR: 'D:/photos', BUILD_NUMBER: '42' }, { allowPlaceholders: false }),
    ).toMatchObject({ env: { PHOTOS_DIR: 'D:/photos' }, notice: [] });
  });

  // latest is what a deploy runs when it names no tag.
  it.each(['42', '0.2.0'])(
    'refuses to fall back for the build %s, whose image would be tagged latest',
    (number) => {
      const env = { BUILD_NUMBER: number };
      expect(() => verifyEnv(env, { allowPlaceholders: false })).toThrow(
        `BUILD_NUMBER is "${number}" and no PHOTOS_DIR is set. A build with a number or a version is tagged latest, and latest never holds the fixture photos`,
      );
      expect(verifyEnv(env, { allowPlaceholders: true }).env['PHOTOS_DIR']).toBe('fixtures/photos');
    },
  );

  it.each([
    'fixtures/photos',
    './fixtures/photos',
    'fixtures/photos/',
    ' fixtures/photos ',
    'fixtures\\photos',
    'fixtures\\photos\\',
    resolve('fixtures/photos'),
    `${resolve('fixtures/photos')}/`,
    // One folder on Windows, and two on Linux.
    ...(process.platform === 'win32'
      ? ['Fixtures/PHOTOS', resolve('fixtures/photos').toUpperCase()]
      : []),
  ])('refuses that build a PHOTOS_DIR that names the fixture photos, as "%s" does', (photos) => {
    const env = { BUILD_NUMBER: '42', PHOTOS_DIR: photos };
    expect(() => verifyEnv(env, { allowPlaceholders: false })).toThrow(
      `BUILD_NUMBER is "42" and PHOTOS_DIR is "${photos.trim()}". A build with a number or a version is tagged latest, and latest never holds the fixture photos`,
    );
    // Neither of these would be tagged latest.
    expect(verifyEnv(env, { allowPlaceholders: true }).env['PHOTOS_DIR']).toBe(photos);
    expect(verifyEnv({ PHOTOS_DIR: photos }, { allowPlaceholders: false }).notice).toEqual([]);
  });

  it('takes a copy of the fixture photos that is somewhere else, which it cannot tell from any other folder', () => {
    for (const photos of ['../fixtures/photos', 'fixtures/photos-copy', 'fixtures/photos/album']) {
      expect(
        verifyEnv({ BUILD_NUMBER: '42', PHOTOS_DIR: photos }, { allowPlaceholders: false }).env[
          'PHOTOS_DIR'
        ],
      ).toBe(photos);
    }
  });

  it.each([{}, { PHOTOS_DIR: 'D:/photos' }])(
    'refuses, before any step, a BUILD_NUMBER that the image scripts would refuse, given %o',
    (photos) => {
      for (const [number, why] of [
        ['latest', 'would give one kind of image the tag of another'],
        ['2026/12/26', 'cannot be part of an image tag'],
      ]) {
        for (const allowPlaceholders of [false, true]) {
          expect(() =>
            verifyEnv({ ...photos, BUILD_NUMBER: number }, { allowPlaceholders }),
          ).toThrow(why);
        }
      }
    },
  );

  // With one, the gates would test that site, and the images would be built and tested by nothing.
  it('refuses a TARGET_URL, names it, and says how to clear it', () => {
    for (const allowPlaceholders of [false, true]) {
      const refused = () =>
        verifyEnv({ TARGET_URL: ' https://hotdog.studio ' }, { allowPlaceholders });
      expect(refused).toThrow('TARGET_URL is "https://hotdog.studio"');
      expect(refused).toThrow('not the images that this run builds');
      expect(refused).toThrow('`Remove-Item Env:TARGET_URL` in PowerShell');
      expect(refused).toThrow('`unset TARGET_URL` in a POSIX shell');
    }
  });

  it('takes a blank TARGET_URL for none, and a CANDIDATE_NETWORK as it is, which the CI image sets', () => {
    for (const env of [{ TARGET_URL: '' }, { TARGET_URL: '  ' }, { CANDIDATE_NETWORK: 'ci' }]) {
      expect(verifyEnv(env, { allowPlaceholders: false }).env).toMatchObject(env);
    }
  });

  it('turns off what would report to anybody, and keeps the rest of the environment', () => {
    expect(
      verifyEnv({ BUILD_NUMBER: '42', ASTRO_TELEMETRY_DISABLED: '0' }, { allowPlaceholders: true })
        .env,
    ).toMatchObject({
      BUILD_NUMBER: '42',
      ASTRO_TELEMETRY_DISABLED: '1',
      CYPRESS_CRASH_REPORTS: '0',
      CYPRESS_COMMERCIAL_RECOMMENDATIONS: '0',
    });
  });
});
