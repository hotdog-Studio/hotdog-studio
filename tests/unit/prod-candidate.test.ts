import { describe, expect, it } from 'vitest';
import {
  candidateUrl,
  createArgs,
  startCandidate,
  type CandidateDeps,
  type DockerResult,
} from '../../scripts/prod/candidate';

const ok = (stdout = ''): DockerResult => ({ code: 0, stdout, stderr: '' });
const failed = (stderr: string): DockerResult => ({ code: 1, stdout: '', stderr });
const ID = 'c0ffee';
const NAME = 'hotdog-studio-candidate-ab12cd34';
const IMAGE = 'hotdog-studio:local-candidate';
const FLAGS = ['--read-only', '--tmpfs', '/tmp'];
const COMMANDS = { build: 'npm run image:this', rebuild: '`npm run image:that`' };
const REMOVED = ['rm', '--force', '--volumes', ID];

/**
 * A Docker that answers each verb from a list, giving the last answer again once the list runs
 * out, and writes down every call. `create` answers with the id, and any other verb succeeds.
 */
function fake(
  answers: Record<string, DockerResult[]> = {},
  site: { answers?: boolean | boolean[]; serves?: boolean } = {},
) {
  const calls: string[][] = [];
  // One answer for each time of asking, and the last of them from then on.
  const answering = [site.answers ?? true].flat();
  const left: Record<string, DockerResult[]> = {
    create: [ok(`${ID}\n`)],
    inspect: [ok('running healthy\n')],
    ...answers,
  };
  const deps: CandidateDeps = {
    docker: async (args) => {
      calls.push([...args]);
      const list = left[args[0] ?? ''] ?? [ok()];
      return (list.length > 1 ? list.shift() : list[0]) ?? ok();
    },
    answers: async () => (answering.length > 1 ? answering.shift() : answering[0]) ?? true,
    serves: async () => site.serves ?? true,
    suffix: () => 'ab12cd34',
    healthTimeoutMs: 40,
    pollMs: 1,
  };
  return { deps, calls, verbs: () => calls.map(([verb]) => verb) };
}

const start = (deps: CandidateDeps, interrupted = new AbortController().signal) =>
  startCandidate(
    {
      target: { kind: 'local' },
      image: IMAGE,
      commands: COMMANDS,
      confinement: FLAGS,
      interrupted,
    },
    deps,
  );

const startOnNetwork = (deps: CandidateDeps) =>
  startCandidate(
    {
      target: { kind: 'network', network: 'ci' },
      image: IMAGE,
      commands: COMMANDS,
      confinement: FLAGS,
      interrupted: new AbortController().signal,
    },
    deps,
  );

describe('createArgs', () => {
  it('publishes the candidate on this machine only, on 8088, and never pulls an image', () => {
    expect(
      createArgs({ image: IMAGE, name: NAME, confinement: FLAGS, target: { kind: 'local' } }),
    ).toEqual([
      'create',
      '--pull',
      'never',
      '--name',
      NAME,
      ...FLAGS,
      '--publish',
      '127.0.0.1:8088:8080',
      IMAGE,
    ]);
    expect(candidateUrl(NAME, { kind: 'local' })).toBe('http://127.0.0.1:8088');
  });

  it('on a network, publishes nothing and is asked for by its name on 8080', () => {
    expect(
      createArgs({
        image: IMAGE,
        name: NAME,
        confinement: FLAGS,
        target: { kind: 'network', network: 'ci' },
      }),
    ).toEqual(['create', '--pull', 'never', '--name', NAME, ...FLAGS, '--network', 'ci', IMAGE]);
    expect(candidateUrl(NAME, { kind: 'network', network: 'ci' })).toBe(`http://${NAME}:8080`);
  });
});

describe('startCandidate', () => {
  it('creates, starts, waits until Docker calls the container healthy, and hands over its address and id', async () => {
    const docker = fake({
      inspect: [ok('running starting\n'), ok('running starting\n'), ok('running healthy\n')],
    });
    expect((await start(docker.deps)).candidate).toEqual({
      url: 'http://127.0.0.1:8088',
      containerId: ID,
    });
    expect(docker.calls[0]).toEqual([
      'create',
      '--pull',
      'never',
      '--name',
      NAME,
      ...FLAGS,
      '--publish',
      '127.0.0.1:8088:8080',
      IMAGE,
    ]);
    expect(docker.verbs()).toEqual(['create', 'start', 'inspect', 'inspect', 'inspect']);
  });

  it('removes what it started by id, once, however often it is asked', async () => {
    const docker = fake();
    const { stop } = await start(docker.deps);
    await stop();
    await stop();
    expect(docker.calls.filter(([verb]) => verb === 'rm')).toEqual([REMOVED]);
  });

  it('says which candidate it could not remove', async () => {
    const docker = fake({ rm: [failed('the daemon is not running\n')] });
    const { stop } = await start(docker.deps);
    await expect(stop()).rejects.toThrow(
      `Could not remove the candidate ${ID}: the daemon is not running`,
    );
  });

  it('says how to make the image that it starts when there is none, and has nothing to remove', async () => {
    const docker = fake({
      create: [failed(`Error response from daemon: No such image: ${IMAGE}`)],
    });
    await expect(start(docker.deps)).rejects.toThrow(
      `There is no image ${IMAGE}. Run \`npm run image:this\` first`,
    );
    expect(docker.verbs()).toEqual(['create']);
  });

  const BY_NAME = ['rm', '--force', '--volumes', NAME];
  const removals = (calls: string[][]) => calls.filter(([verb]) => verb === 'rm');

  it('passes on what the engine said when it refuses to create the candidate, and has nothing to remove', async () => {
    const docker = fake({
      create: [
        failed('Error response from daemon: Conflict. The container name is already in use\n'),
      ],
    });
    await expect(start(docker.deps)).rejects.toThrow(
      'Could not create the candidate: Error response from daemon: Conflict',
    );
    expect(docker.verbs()).toEqual(['create']);
  });

  it('removes by name, once, a candidate whose creation got no answer from the engine', async () => {
    const docker = fake({
      create: [failed('Docker did not answer `docker create` within 120 s')],
    });
    await expect(start(docker.deps)).rejects.toThrow(
      'Could not create the candidate: Docker did not answer',
    );
    expect(removals(docker.calls)).toEqual([BY_NAME]);
  });

  it('keeps removing by name a candidate whose creation the interruption cut off, because the engine may be making it still', async () => {
    const docker = fake({ create: [failed('Command failed: docker create')] });
    await expect(start(docker.deps, AbortSignal.abort())).rejects.toThrow(
      'The run was interrupted before the candidate was healthy',
    );
    expect(removals(docker.calls)).toEqual(Array.from({ length: 8 }, () => BY_NAME));
  });

  it('goes on with those removals when the first of them fails, and fails only if the last one does', async () => {
    const interrupted = AbortSignal.abort();
    const create = [failed('Command failed: docker create')];
    const once = fake({ create, rm: [failed('the engine is busy'), ok()] });
    await expect(start(once.deps, interrupted)).rejects.toThrow(
      /^The run was interrupted before the candidate was healthy$/,
    );
    expect(removals(once.calls)).toHaveLength(8);
    const always = fake({ create, rm: [failed('the engine is busy')] });
    await expect(start(always.deps, interrupted)).rejects.toThrow(
      `Could not remove the candidate ${NAME}: the engine is busy`,
    );
    expect(removals(always.calls)).toHaveLength(8);
  });

  it('waits for a port that answers a moment after the container is healthy', async () => {
    const docker = fake({}, { answers: [false, false, true] });
    expect((await start(docker.deps)).candidate.containerId).toBe(ID);
    expect(removals(docker.calls)).toEqual([]);
  });

  it('gives the interruption as the reason when it ended a Docker command, not what the command said', async () => {
    const docker = fake({ start: [failed('Command failed: docker start')] });
    await expect(start(docker.deps, AbortSignal.abort())).rejects.toThrow(
      /^The run was interrupted before the candidate was healthy$/,
    );
    expect(removals(docker.calls)).toEqual([REMOVED]);
  });

  it.each([
    [
      'its port is taken',
      { start: [failed('Bind for 127.0.0.1:8088 failed: port is already allocated')] },
      {},
      'Port 8088 is taken',
    ],
    [
      'Docker will not start it',
      { start: [failed('OCI runtime create failed\n')] },
      {},
      'Could not start the candidate: OCI runtime create failed',
    ],
    [
      'it stops at once, as it does with no /tmp to write to',
      {
        inspect: [ok('exited unhealthy\n')],
        logs: [ok('mkdir() "/tmp/proxy_temp" failed')],
      },
      {},
      'The candidate stopped before it was healthy (exited unhealthy). Its log ends:\nmkdir() "/tmp/proxy_temp" failed',
    ],
    [
      'it never calls itself healthy',
      { inspect: [ok('running starting\n')], logs: [ok('still starting')] },
      {},
      'The candidate was not healthy within 0.04 s (running starting). Its log ends:\nstill starting',
    ],
    [
      'nothing answers at its address',
      {},
      { answers: false },
      'The candidate is healthy, and nothing answered on http://127.0.0.1:8088 in 5 tries. The port is published on this machine alone, so a run inside a container cannot reach it: set CANDIDATE_NETWORK there',
    ],
    [
      'what answers is not the build in dist/',
      {},
      { serves: false },
      'What answers on http://127.0.0.1:8088 is not the site in dist/. Build the image again with `npm run image:that`: it was made from another build',
    ],
  ])('removes the candidate and says why when %s', async (_why, answers, site, message) => {
    const docker = fake(answers, site);
    await expect(start(docker.deps)).rejects.toThrow(message);
    expect(docker.calls.at(-1)).toEqual(REMOVED);
  });

  it("shows the end of the log, which nginx writes to Docker's error stream", async () => {
    const docker = fake({
      inspect: [ok('exited unhealthy\n')],
      logs: [{ code: 0, stdout: 'started\n', stderr: 'mkdir() failed\n' }],
    });
    await expect(start(docker.deps)).rejects.toThrow('Its log ends:\nstarted\nmkdir() failed');
    expect(docker.calls).toContainEqual(['logs', '--tail', '20', ID]);
  });

  it('keeps why the candidate failed when it cannot remove it either', async () => {
    const docker = fake({ rm: [failed('the daemon is not running')] }, { serves: false });
    await expect(start(docker.deps)).rejects.toThrow(
      /is not the site in dist\/[^]*Could not remove the candidate c0ffee: the daemon is not running/,
    );
  });

  it('says that the checks must be on the network too, when nothing answers on it', async () => {
    const docker = fake({}, { answers: false });
    await expect(startOnNetwork(docker.deps)).rejects.toThrow(
      `nothing answered on http://${NAME}:8080 in 5 tries. With CANDIDATE_NETWORK, the checks must run in a container that is on the network "ci" too`,
    );
    expect(docker.calls.at(-1)).toEqual(REMOVED);
  });

  it('stops waiting and removes the candidate when the run is interrupted', async () => {
    const docker = fake({ inspect: [ok('running starting\n')] });
    await expect(
      start({ ...docker.deps, healthTimeoutMs: 60_000 }, AbortSignal.abort()),
    ).rejects.toThrow('The run was interrupted before the candidate was healthy');
    expect(docker.calls.at(-1)).toEqual(REMOVED);
  });

  it('starts nothing for a site that somebody else runs, and refuses one that does not answer or is another build', async () => {
    const input = {
      target: { kind: 'url', url: 'https://hotdog.studio' } as const,
      image: IMAGE,
      commands: COMMANDS,
      confinement: FLAGS,
      interrupted: new AbortController().signal,
    };
    const docker = fake();
    const { candidate, stop } = await startCandidate(input, docker.deps);
    await stop();
    expect([candidate, docker.calls]).toEqual([
      { url: 'https://hotdog.studio', containerId: undefined },
      [],
    ]);
    await expect(startCandidate(input, fake({}, { answers: false }).deps)).rejects.toThrow(
      'Nothing answers on https://hotdog.studio',
    );
    await expect(startCandidate(input, fake({}, { serves: false }).deps)).rejects.toThrow(
      'What answers on https://hotdog.studio is not the site in dist/. The checks compare that site with this build',
    );
  });
});
