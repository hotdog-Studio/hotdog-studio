import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import site from '../../src/site.config';

const lines = (file: string): string[] => readFileSync(file, 'utf8').split(/\r?\n/);
const dockerfile = lines('docker/Dockerfile');
/** The value the Dockerfile gives the label `org.opencontainers.image.<name>`. */
const label = (name: string): string | undefined =>
  dockerfile
    .map((line) => new RegExp(`org\\.opencontainers\\.image\\.${name}="([^"]*)"`).exec(line)?.[1])
    .find((value) => value !== undefined);

it('the build context is an allowlist: the built site and the nginx files, and nothing else', () => {
  expect(lines('.dockerignore').filter((line) => line !== '' && !line.startsWith('#'))).toEqual([
    '*',
    '!dist/**',
    '!docker/nginx/**',
  ]);
});

it('the image starts from a full version of the unprivileged nginx image, never from a tag that moves', () => {
  expect(dockerfile.filter((line) => line.startsWith('FROM '))).toEqual([
    expect.stringMatching(/^FROM nginxinc\/nginx-unprivileged:\d+\.\d+\.\d+-alpine$/),
  ]);
});

it('the image is labelled as this site, and takes its build number and commit from the build', () => {
  expect([label('source'), label('url')]).toEqual([site.repository, import.meta.env.SITE]);
  expect([label('version'), label('revision')]).toEqual(['${VERSION}', '${REVISION}']);
});

it('the image runs as the unprivileged user, and checks its own health as the spec has it', () => {
  expect(dockerfile.filter((line) => line.startsWith('USER ')).at(-1)).toBe('USER 101');
  expect(dockerfile.join('\n')).toContain(
    'CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1',
  );
});
