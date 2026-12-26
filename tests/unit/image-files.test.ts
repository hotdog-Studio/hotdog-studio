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

it('the image starts from a full version of the unprivileged nginx image, held by its digest: never from a tag that moves, and never from a tag alone', () => {
  expect(dockerfile.filter((line) => line.startsWith('FROM '))).toEqual([
    expect.stringMatching(
      /^FROM nginxinc\/nginx-unprivileged:\d+\.\d+\.\d+-alpine@sha256:[0-9a-f]{64}$/,
    ),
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

it('the image says when it was made, in the last lines of the file, so that the time puts nothing out of the build cache', () => {
  expect(label('created')).toBe('${CREATED}');
  const instructions = dockerfile.filter((line) => /^[A-Z]+ /.test(line));
  expect(instructions.slice(-2)).toEqual([
    'ARG CREATED=unknown',
    'LABEL org.opencontainers.image.created="${CREATED}"',
  ]);
});

it("the server's configuration is given to root, which the base image gives to the server's own user", () => {
  expect(dockerfile).toContain(
    'RUN rm -rf /usr/share/nginx/html/* && chown -R root:root /etc/nginx',
  );
});

it('the release image is the candidate and one file, copied from a context that holds nothing else', () => {
  const release = lines('docker/Dockerfile.release').filter((line) => /^[A-Z]+ /.test(line));
  expect(release).toEqual([
    'ARG CANDIDATE',
    'FROM ${CANDIDATE}',
    'COPY --chmod=755 summary.json /usr/share/nginx/html/quality/summary.json',
  ]);
});
