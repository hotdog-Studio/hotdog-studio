import { readFileSync } from 'node:fs';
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
  it('refuses to fall back for the one build whose image would be tagged latest', () => {
    expect(() => verifyEnv({ BUILD_NUMBER: '42' }, { allowPlaceholders: false })).toThrow(
      'BUILD_NUMBER is "42" and no PHOTOS_DIR is set. A build with a number is tagged latest, and latest never holds the fixture photos',
    );
    expect(verifyEnv({ BUILD_NUMBER: '42' }, { allowPlaceholders: true }).env['PHOTOS_DIR']).toBe(
      'fixtures/photos',
    );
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
