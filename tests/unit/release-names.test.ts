import { describe, expect, it } from 'vitest';
import type { DockerResult } from '../../scripts/prod/candidate';
import { giveReleaseNames } from '../../scripts/prod/release-names';

const ok: DockerResult = { code: 0, stdout: '', stderr: '' };
const failed = (stderr: string): DockerResult => ({ code: 1, stdout: '', stderr });
const UNTESTED = 'hotdog-studio:42-untested';
const NAMES = ['hotdog-studio:42', 'hotdog-studio:latest'];

/** A Docker that fails the commands `refuses` picks out, and writes down every call. */
function fake(refuses: (command: string) => boolean = () => false) {
  const calls: string[] = [];
  const docker = async (args: readonly string[]): Promise<DockerResult> => {
    calls.push(args.join(' '));
    return refuses(args.join(' ')) ? failed('the daemon said no\n') : ok;
  };
  return { calls, docker };
}

const give = (
  { docker }: ReturnType<typeof fake>,
  run: { passed?: boolean; interrupted?: boolean; deployedSite?: boolean } = {},
) =>
  giveReleaseNames(
    {
      untested: UNTESTED,
      names: NAMES,
      passed: true,
      interrupted: false,
      deployedSite: false,
      ...run,
    },
    docker,
  );

describe('the names of a release image', () => {
  it('are given in order once the test has passed, and the untested one is then taken off', async () => {
    const docker = fake();
    expect(await give(docker)).toEqual({
      code: 0,
      line: 'The image passed, and is now hotdog-studio:42 and hotdog-studio:latest',
    });
    expect(docker.calls).toEqual([
      `tag ${UNTESTED} hotdog-studio:42`,
      `tag ${UNTESTED} hotdog-studio:latest`,
      `image rm ${UNTESTED}`,
    ]);
  });

  it.each([
    ['whose test failed', { passed: false }],
    // The stage can have passed by the time a person stops the run.
    ['that was interrupted, whatever its test said', { interrupted: true }],
  ])('are not given by a run %s, and the command fails', async (_what, run) => {
    const docker = fake();
    const { code, line } = await give(docker, run);
    expect([code, docker.calls]).toEqual([1, []]);
    expect(line).toContain(`No release name was given. The image is still ${UNTESTED}`);
  });

  it.each([
    [true, 0],
    [false, 1],
  ])(
    'are not given for a deployed site, whether or not it passed (%s)',
    async (passed, expected) => {
      const docker = fake();
      const { code, line } = await give(docker, { passed, deployedSite: true });
      expect([code, docker.calls]).toEqual([expected, []]);
      expect(line).toBe(
        'No release name was given: TARGET_URL is set, so this tested a deployed site and no image of this machine',
      );
    },
  );

  it('a name that could not be given fails the command, says which, and leaves the untested name on', async () => {
    const docker = fake((command) => command.endsWith(' hotdog-studio:latest'));
    expect(await give(docker)).toEqual({
      code: 1,
      line: `Could not give ${UNTESTED} the name hotdog-studio:latest: the daemon said no. It was given hotdog-studio:42`,
    });
    expect(docker.calls.at(-1)).toBe(`tag ${UNTESTED} hotdog-studio:latest`);
  });

  it('a first name that could not be given says that none was, and tries no other', async () => {
    const docker = fake((command) => command.startsWith('tag '));
    expect((await give(docker)).line).toMatch(/the daemon said no\. It was given no other name$/);
    expect(docker.calls).toHaveLength(1);
  });

  it('an untested name that could not be taken off fails the command, and says which', async () => {
    const docker = fake((command) => command.startsWith('image rm'));
    expect(await give(docker)).toEqual({
      code: 1,
      line: `The image passed, and is now hotdog-studio:42 and hotdog-studio:latest. Could not take the name ${UNTESTED} off it: the daemon said no`,
    });
  });
});
