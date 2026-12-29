import { describe, expect, it } from 'vitest';
import {
  buildIdentity,
  candidateBuildArgs,
  candidateImage,
  movesLatest,
  releaseBuildArgs,
  releaseImage,
  releaseTags,
  untestedImage,
} from '../../scripts/image/tag';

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
    expect(
      candidateBuildArgs(
        { BUILD_NUMBER: '42', GIT_COMMIT: 'abc1234' },
        new Date('2026-12-25T10:30:00Z'),
      ),
    ).toEqual([
      'build',
      '--file',
      'docker/Dockerfile',
      '--tag',
      'hotdog-studio:42-candidate',
      '--build-arg',
      'VERSION=42',
      '--build-arg',
      'REVISION=abc1234',
      '--build-arg',
      'CREATED=2026-12-25T10:30:00.000Z',
      '.',
    ]);
  });
});

describe("the release image's name", () => {
  it.each(['42', '20261226', '0.1.0', '12.30.400'])(
    'moves latest for the build number "%s", which is a number or a version',
    (number) => {
      expect(movesLatest({ BUILD_NUMBER: number }, false)).toBe(true);
      expect(releaseTags({ BUILD_NUMBER: number }, false)).toEqual([
        `hotdog-studio:${number}`,
        'hotdog-studio:latest',
      ]);
      expect(movesLatest({ BUILD_NUMBER: number }, true)).toBe(false);
    },
  );

  it.each(['gates-42', '1.2', '1.2.3.4', 'v1.2.3', '1.2.3-rc1', '1.2.x', 'main-0.1.0-7'])(
    'leaves latest where it is for the build number "%s", which is neither',
    (number) => {
      expect(movesLatest({ BUILD_NUMBER: number }, false)).toBe(false);
      expect(releaseTags({ BUILD_NUMBER: number }, false)).toEqual([`hotdog-studio:${number}`]);
    },
  );

  it('a run that passed makes hotdog-studio:<n>, and latest too when the build number is a number', () => {
    expect(releaseTags({ BUILD_NUMBER: '42' }, false)).toEqual([
      'hotdog-studio:42',
      'hotdog-studio:latest',
    ]);
    expect(releaseTags({ BUILD_NUMBER: '20261226' }, false)).toEqual([
      'hotdog-studio:20261226',
      'hotdog-studio:latest',
    ]);
    // A run on somebody's own machine has no number, and a branch's build in CI is named for its
    // branch. Neither is what a deploy would run, so neither moves latest.
    expect(releaseTags({}, false)).toEqual(['hotdog-studio:local']);
    expect(releaseTags({ BUILD_NUMBER: ' ' }, false)).toEqual(['hotdog-studio:local']);
    expect(releaseTags({ BUILD_NUMBER: 'gates-42' }, false)).toEqual(['hotdog-studio:gates-42']);
  });

  it('a run that was given --allow-placeholders makes one tag of its own: never the plain number, never latest', () => {
    expect(releaseTags({ BUILD_NUMBER: '42' }, true)).toEqual(['hotdog-studio:42-placeholders']);
    expect(releaseTags({}, true)).toEqual(['hotdog-studio:local-placeholders']);
    expect([
      releaseImage({ BUILD_NUMBER: '42' }, true),
      releaseImage({ BUILD_NUMBER: '42' }, false),
    ]).toEqual(['hotdog-studio:42-placeholders', 'hotdog-studio:42']);
  });

  it('an image that is built and not yet tested has a name of its own, which no deploy would name', () => {
    expect([
      untestedImage({}, false),
      untestedImage({ BUILD_NUMBER: '42' }, false),
      untestedImage({ BUILD_NUMBER: '42' }, true),
    ]).toEqual([
      'hotdog-studio:local-untested',
      'hotdog-studio:42-untested',
      'hotdog-studio:42-placeholders-untested',
    ]);
  });

  it('the longest build number still leaves a tag that Docker takes, with the longest ending on it', () => {
    const [, tag = ''] = untestedImage({ BUILD_NUMBER: '1'.repeat(101) }, true).split(':');
    expect(tag.length).toBeLessThanOrEqual(128);
  });

  it.each(['latest', '7-placeholders', '7-candidate', '7-untested'])(
    'refuses the build number "%s", which would give one kind of image the tag of another',
    (number) => {
      for (const name of [
        candidateImage,
        (env: { BUILD_NUMBER: string }) => releaseTags(env, false),
        (env: { BUILD_NUMBER: string }) => releaseTags(env, true),
      ]) {
        expect(() => name({ BUILD_NUMBER: number })).toThrow(
          `BUILD_NUMBER is "${number}", which would give one kind of image the tag of another`,
        );
      }
    },
  );

  it('takes a build number that only holds one of those words', () => {
    expect(releaseTags({ BUILD_NUMBER: 'latest-7' }, false)[0]).toBe('hotdog-studio:latest-7');
    expect(candidateImage({ BUILD_NUMBER: 'candidate-7' })).toBe(
      'hotdog-studio:candidate-7-candidate',
    );
  });

  it('is built on the candidate of the same build under the untested name alone, with the folder that holds the summary as its whole context', () => {
    expect(releaseBuildArgs({ BUILD_NUMBER: '42' }, false)).toEqual([
      'build',
      '--file',
      'docker/Dockerfile.release',
      '--tag',
      'hotdog-studio:42-untested',
      '--build-arg',
      'CANDIDATE=hotdog-studio:42-candidate',
      'reports/quality',
    ]);
    expect(releaseBuildArgs({}, true)).toEqual([
      'build',
      '--file',
      'docker/Dockerfile.release',
      '--tag',
      'hotdog-studio:local-placeholders-untested',
      '--build-arg',
      'CANDIDATE=hotdog-studio:local-candidate',
      'reports/quality',
    ]);
  });
});
