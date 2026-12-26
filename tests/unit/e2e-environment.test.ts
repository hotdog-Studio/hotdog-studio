import { describe, expect, it } from 'vitest';
import { settingsFromEnvironment } from '../../scripts/e2e/environment';

describe('settingsFromEnvironment', () => {
  it('an environment without them has none', () => {
    expect(settingsFromEnvironment({})).toEqual([]);
  });

  it.each([
    'CYPRESS_BASE_URL',
    'CYPRESS_baseUrl',
    'cypress_base_url',
    'CYPRESS_BASE-URL',
    'CYPRESS_RETRIES',
    'CYPRESS_SPEC_PATTERN',
    'CYPRESS_specPattern',
    'CYPRESS_EXCLUDE_SPEC_PATTERN',
    'cypress_exclude-spec-pattern',
    'CYPRESS_TEST_ISOLATION',
    'CYPRESS_testIsolation',
    'CYPRESS_EXPOSE',
    'cypress_expose',
  ])('reports %s under the name it was given', (name) => {
    expect(settingsFromEnvironment({ PATH: '/bin', [name]: 'x' })).toEqual([name]);
  });

  it('reports both, sorted', () => {
    expect(settingsFromEnvironment({ CYPRESS_RETRIES: '2', CYPRESS_BASE_URL: 'x' })).toEqual([
      'CYPRESS_BASE_URL',
      'CYPRESS_RETRIES',
    ]);
  });

  it('leaves every other name alone', () => {
    const others = {
      CYPRESS_CACHE_FOLDER: 'x',
      // Not refused at the door: the runner reads the viewport back from each pass's result.
      CYPRESS_VIEWPORT_WIDTH: '1000',
      BASE_URL: 'x',
      NOT_CYPRESS_BASE_URL: 'x',
      CYPRESS_RETRIES_OLD: '2',
    };
    expect(settingsFromEnvironment(others)).toEqual([]);
  });
});
