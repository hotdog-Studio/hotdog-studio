import { describe, expect, it } from 'vitest';
import { withCleanUp } from '../../scripts/ci/clean-up';

const NAME = 'hotdog-studio-ci-ab12cd34';
const LISTED = `ps --all --quiet --no-trunc --filter network=${NAME}`;
const removal = (container: string) => `rm --force --volumes ${container}`;

/**
 * A Docker whose network holds `left` the first time it is asked and nothing after that, and that
 * throws, as `execFileSync` does, at the commands `refuses` picks out.
 */
function fake(
  left: string[] = [],
  refuses: (command: string, call: number) => boolean = () => false,
) {
  const calls: string[] = [];
  const said: string[] = [];
  let pauses = 0;
  let listed = 0;
  const deps = {
    docker: (...args: string[]): string => {
      const command = args.join(' ');
      calls.push(command);
      if (refuses(command, calls.length)) throw new Error(`Command failed: docker ${command}`);
      if (args[0] !== 'ps') return '';
      listed += 1;
      return listed === 1 ? left.join('\n') : '';
    },
    say: (line: string) => said.push(line),
    pause: async () => {
      pauses += 1;
    },
  };
  return { deps, calls, said, pauses: () => pauses };
}

const made = (interrupted = false) => ({ container: 'c0ffee', network: NAME, interrupted });

describe('the clean-up of an in-image run', () => {
  it('removes the container, what is left on its network, and the network, and hands on how the command ended', async () => {
    const docker = fake(['beef01', 'beef02']);
    expect(
      await withCleanUp(
        async () => 3,
        () => made(),
        docker.deps,
      ),
    ).toBe(3);
    expect(docker.calls).toEqual([
      removal('c0ffee'),
      LISTED,
      removal('beef01'),
      removal('beef02'),
      `network rm ${NAME}`,
    ]);
    expect(docker.said).toEqual([]);
  });

  it('goes on when the first removal fails, says so, and ends a run that had passed with 1', async () => {
    const docker = fake(['beef01', 'beef02'], (_command, call) => call === 1);
    expect(
      await withCleanUp(
        async () => 0,
        () => made(),
        docker.deps,
      ),
    ).toBe(1);
    expect(docker.calls).toHaveLength(5);
    expect(docker.calls.at(-1)).toBe(`network rm ${NAME}`);
    expect(docker.said).toEqual([
      `[in-image] could not clean up: Command failed: docker ${removal('c0ffee')}`,
    ]);
  });

  it.each([
    ['one container on the network cannot be removed', removal('beef01')],
    ['the network cannot be listed', LISTED],
    ['the network cannot be removed', `network rm ${NAME}`],
  ])('still tries everything else when %s, and ends with 1', async (_what, refused) => {
    const docker = fake(['beef01', 'beef02'], (command) => command === refused);
    expect(
      await withCleanUp(
        async () => 0,
        () => made(),
        docker.deps,
      ),
    ).toBe(1);
    expect(docker.calls.at(-1)).toBe(`network rm ${NAME}`);
    if (refused !== LISTED) expect(docker.calls).toContain(removal('beef02'));
    expect(docker.said).toHaveLength(1);
  });

  it('after an interruption, looks at the network eight times, because the engine may be making a container still', async () => {
    const docker = fake(['beef01'], (command) => command === removal('beef01'));
    await withCleanUp(
      async () => 1,
      () => made(true),
      docker.deps,
    );
    expect(docker.calls.filter((command) => command === LISTED)).toHaveLength(8);
    expect(docker.pauses()).toBe(7);
    expect(docker.calls.at(-1)).toBe(`network rm ${NAME}`);
  });

  it('asks what there is to remove only when the run has ended, and removes nothing that was not made', async () => {
    const docker = fake();
    let container: string | undefined;
    const work = async () => {
      container = 'c0ffee';
      return 0;
    };
    await withCleanUp(
      work,
      () => ({ container, network: undefined, interrupted: false }),
      docker.deps,
    );
    expect(docker.calls).toEqual([removal('c0ffee')]);
    const nothing = fake();
    const none = { container: undefined, network: undefined, interrupted: false };
    expect(
      await withCleanUp(
        async () => 0,
        () => none,
        nothing.deps,
      ),
    ).toBe(0);
    expect(nothing.calls).toEqual([]);
  });

  it('cleans up after a run that threw, and hands on why it threw whatever the clean-up said', async () => {
    const docker = fake([], (_command, call) => call === 1);
    const work = () => Promise.reject(new Error('Could not copy the checkout'));
    await expect(withCleanUp(work, () => made(), docker.deps)).rejects.toThrow(
      'Could not copy the checkout',
    );
    expect(docker.calls.at(-1)).toBe(`network rm ${NAME}`);
    expect(docker.said).toHaveLength(1);
  });
});
