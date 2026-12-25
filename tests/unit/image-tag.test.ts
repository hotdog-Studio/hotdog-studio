import { describe, expect, it } from 'vitest';
import { buildIdentity, candidateBuildArgs, candidateImage } from '../../scripts/image/tag';

describe("the candidate image's name", () => {
  it('a build is named by its number and its commit, and a build with neither says so', () => {
    expect(buildIdentity({ BUILD_NUMBER: '42', GIT_COMMIT: 'abc1234' })).toEqual({
      version: '42',
      revision: 'abc1234',
    });
    expect(buildIdentity({})).toEqual({ version: 'local', revision: 'unknown' });
  });

  it('a variable that CI exports empty counts as absent, and a value loses the space around it', () => {
    expect(buildIdentity({ BUILD_NUMBER: '  ', GIT_COMMIT: '' })).toEqual({
      version: 'local',
      revision: 'unknown',
    });
    expect(buildIdentity({ BUILD_NUMBER: ' 42\n', GIT_COMMIT: ' abc1234 ' })).toEqual({
      version: '42',
      revision: 'abc1234',
    });
  });

  it.each(['4 2', '../x', 'a:b', '-1', 'caf\u00e9'])(
    'refuses the build number "%s", which no image tag can hold',
    (number) => {
      expect(() => buildIdentity({ BUILD_NUMBER: number })).toThrow(
        `BUILD_NUMBER is "${number}", which cannot be part of an image tag`,
      );
    },
  );

  // The rule allows the characters Docker allows and stops at 101 characters, which with
  // `-candidate` stays inside Docker's 128.
  it('takes a build number of 101 characters, and none longer', () => {
    expect(candidateImage({ BUILD_NUMBER: '1'.repeat(101) })).toBe(
      `hotdog-studio:${'1'.repeat(101)}-candidate`,
    );
    expect(() => buildIdentity({ BUILD_NUMBER: '1'.repeat(102) })).toThrow(
      'which cannot be part of an image tag',
    );
  });

  it('the candidate is hotdog-studio:<n>-candidate, built from docker/Dockerfile with the repository root as its context', () => {
    expect(candidateImage({})).toBe('hotdog-studio:local-candidate');
    expect(candidateBuildArgs({ BUILD_NUMBER: '42', GIT_COMMIT: 'abc1234' })).toEqual([
      'build',
      '--file',
      'docker/Dockerfile',
      '--tag',
      'hotdog-studio:42-candidate',
      '--build-arg',
      'VERSION=42',
      '--build-arg',
      'REVISION=abc1234',
      '.',
    ]);
  });
});
