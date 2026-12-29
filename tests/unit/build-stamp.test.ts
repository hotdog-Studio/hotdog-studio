import { describe, expect, it } from 'vitest';
import { formatBuildStamp } from '../../src/lib/build-stamp';

describe('formatBuildStamp', () => {
  it.each([
    [{ BUILD_NUMBER: '42', GIT_COMMIT: 'abc1234def5678' }, 'Build #42 · abc1234'],
    [{ BUILD_NUMBER: '42' }, 'Build #42'],
    [{ BUILD_NUMBER: '42', GIT_COMMIT: '' }, 'Build #42'],
    [{}, 'local build'],
    [{ BUILD_NUMBER: '', GIT_COMMIT: '' }, 'local build'],
    [{ BUILD_NUMBER: '  ' }, 'local build'],
    [{ GIT_COMMIT: 'abc1234def' }, 'local build'],
    // Both values are trimmed before use, and a blank commit counts as absent too.
    [{ BUILD_NUMBER: ' 42 ', GIT_COMMIT: '  abc1234def  ' }, 'Build #42 · abc1234'],
    [{ BUILD_NUMBER: '42', GIT_COMMIT: '   ' }, 'Build #42'],
    // A release has a version for its number, and is stamped with that.
    [{ BUILD_NUMBER: '0.2.0', GIT_COMMIT: 'abc1234def5678' }, 'v0.2.0 · abc1234'],
    [{ BUILD_NUMBER: ' 12.30.400 ' }, 'v12.30.400'],
    [{ BUILD_NUMBER: 'side-7', GIT_COMMIT: 'abc1234' }, 'Build #side-7 · abc1234'],
    [{ BUILD_NUMBER: '1.2' }, 'Build #1.2'],
  ])('real mode: %j → %s', (env, expected) => expect(formatBuildStamp(env, 'real')).toBe(expected));

  it.each(['42', '0.2.0'])(
    'fixture builds say local build for the build number %s, so visual baselines stay stable',
    (number) => {
      expect(formatBuildStamp({ BUILD_NUMBER: number, GIT_COMMIT: 'abc1234def' }, 'fixtures')).toBe(
        'local build',
      );
    },
  );
});
