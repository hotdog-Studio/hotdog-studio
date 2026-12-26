import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildIdentity } from '../../scripts/image/tag';
import { built, builtFiles, CONTAINER, docker } from './site';

const WEB_ROOT = '/usr/share/nginx/html';
const id = CONTAINER ?? '';

const inspect = (format: string): unknown =>
  JSON.parse(docker('inspect', '--format', `{{json ${format}}}`, id));

/** One field of /proc/1/status, which describes the server's own process. */
const ofServer = (field: string): string[] =>
  docker('exec', id, 'cat', '/proc/1/status')
    .split('\n')
    .filter((line) => line.startsWith(`${field}:`))
    .flatMap((line) => line.split(/\s+/).slice(1));

const sha256 = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

/** The SHA-256 of every file under a folder of the container, by its path from that folder. */
const heldIn = (folder: string): Record<string, string> =>
  // Each line is 64 hex characters, two spaces, `./` and the path.
  Object.fromEntries(
    docker('exec', id, 'sh', '-c', `cd ${folder} && find . -type f -exec sha256sum {} +`)
      .split('\n')
      .map((line) => [line.slice(68), line.slice(0, 64)]),
  );

// The checks below are skipped without a container id, and only a site that somebody else runs may
// go without them: were the id lost on its way here, what was built would go unproved and the stage
// would pass as if it had been asked to skip them. A blank TARGET_URL counts as not set.
it('has a container to look inside, unless TARGET_URL names the site', () => {
  expect(CONTAINER === undefined).toBe(Boolean(process.env.TARGET_URL?.trim()));
});

// With TARGET_URL there is no container to look inside, and these are reported as skipped.
// The timeout is for a site with thousands of photos, each of which is hashed on both sides.
describe.skipIf(CONTAINER === undefined)('the running container', { timeout: 60_000 }, () => {
  it('serves as a user that is not root, with no capability and no way to gain one', () => {
    const uids = ofServer('Uid');
    expect([uids.length, uids.includes('0')]).toEqual([4, false]);
    expect([ofServer('CapEff'), ofServer('CapPrm'), ofServer('NoNewPrivs')]).toEqual([
      ['0000000000000000'],
      ['0000000000000000'],
      ['1'],
    ]);
  });

  // The base image gives the configuration to the server's own user. Were that left, only the
  // read-only root would keep a server that was broken into from rewriting it.
  it('owns nothing of its own configuration', () => {
    expect(docker('exec', id, 'find', '/etc/nginx', '-user', 'nginx')).toBe('');
  });

  // The base image has a label of that name, with the day the base image was built.
  it('says when it was made, which is after the site it holds was built', () => {
    const labels = inspect('.Config.Labels') as Record<string, string>;
    const made = labels['org.opencontainers.image.created'] ?? '';
    expect(made).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
    expect(Date.parse(made)).toBeGreaterThanOrEqual(
      Math.floor(statSync('dist/index.html').mtimeMs),
    );
  });

  it('calls itself healthy', () => {
    expect(inspect('.State.Health.Status')).toBe('healthy');
  });

  it('was started as the site is deployed: a read-only root, /tmp in memory, every capability dropped, no new privileges', () => {
    expect([
      inspect('.HostConfig.ReadonlyRootfs'),
      Object.keys(inspect('.HostConfig.Tmpfs') as object),
      inspect('.HostConfig.CapDrop'),
      inspect('.HostConfig.SecurityOpt'),
    ]).toEqual([true, ['/tmp'], ['ALL'], ['no-new-privileges:true']]);
  });

  it('cannot write to its own site, and can write to /tmp', () => {
    const tried = docker(
      'exec',
      id,
      'sh',
      '-c',
      `touch ${WEB_ROOT}/probe 2>&1; echo "site $?"; touch /tmp/probe; echo "tmp $?"; rm -f /tmp/probe`,
    );
    expect(tried).toContain('Read-only file system');
    expect(tried.split('\n').slice(-2)).toEqual(['site 1', 'tmp 0']);
  });

  // An image from before the last build, or the last change to an nginx file, fails one of these two.
  it('holds the site in dist/, byte for byte, and no other file', () => {
    expect(heldIn(WEB_ROOT)).toEqual(
      Object.fromEntries(builtFiles().map((file) => [file, sha256(built(file))])),
    );
  });

  it('runs the nginx files of this checkout, and no other', () => {
    const ours = readdirSync('docker/nginx', { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/'));
    expect(heldIn('/etc/nginx/conf.d')).toEqual(
      Object.fromEntries(
        ours.map((file) => [file.replace('docker/nginx/', ''), sha256(readFileSync(file))]),
      ),
    );
  });

  it('names the build it is', () => {
    const labels = inspect('.Config.Labels') as Record<string, string>;
    const { version, revision } = buildIdentity(process.env);
    expect([
      labels['org.opencontainers.image.version'],
      labels['org.opencontainers.image.revision'],
    ]).toEqual([version, revision]);
  });
});
