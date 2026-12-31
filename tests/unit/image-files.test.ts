import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import site from '../../src/site.config';

const lines = (file: string): string[] => readFileSync(file, 'utf8').split(/\r?\n/);
const dockerfile = lines('docker/Dockerfile');
/** The stage that the image is made of: from its FROM to the end of the file. */
const finalStage = dockerfile.slice(dockerfile.findLastIndex((line) => line.startsWith('FROM ')));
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

it('every stage starts from a full version of the unprivileged nginx image, held by its digest, or from a stage of this file: never from a tag that moves, and never from a tag alone', () => {
  const froms = dockerfile
    .filter((line) => line.startsWith('FROM '))
    .map((line) => line.split(' ').slice(1));
  const stages = froms.flatMap(([, as, name]) => (as === 'AS' && name ? [name] : []));
  const images = froms.map(([image = '']) => image).filter((image) => !stages.includes(image));
  expect(images.length).toBeGreaterThan(0);
  // One image, so that the stages cannot come apart.
  expect(new Set(images)).toEqual(
    new Set([
      expect.stringMatching(
        /^nginxinc\/nginx-unprivileged:\d+\.\d+\.\d+-alpine@sha256:[0-9a-f]{64}$/,
      ),
    ]),
  );
});

// The photos are nearly the whole weight of the image and seldom change: in a layer of their own,
// a release with new pages pushes and pulls the pages alone.
it('the photo files have a layer of their own, and everything else of the site is in a later one', () => {
  expect(finalStage.filter((line) => line.startsWith('COPY '))).toEqual([
    'COPY --chmod=755 --from=split /photo-files/ /usr/share/nginx/html/',
    'COPY --chmod=755 docker/nginx/ /etc/nginx/conf.d/',
    'COPY --chmod=755 --from=split /site/ /usr/share/nginx/html/',
  ]);
  const split = dockerfile.join('\n');
  expect(split).toContain('COPY dist/ /site/');
  // Every build writes dist/ anew, and a layer holds the times of its files and folders.
  expect(split).toContain('find /photo-files -exec touch -h -d @0 {} +');
  expect(split).toContain("-name '*.avif' -o -name '*.webp' -o -name '*.jpg'");
});

// The servers keep their images in Docker's classic store, which knows a layer by itself together with
// everything under it. A layer under the photos that changes has all of them fetched again.
it('the photos are copied straight after FROM, so that their layer depends on the pinned base alone', () => {
  const [, first] = finalStage.filter((line) => /^[A-Z]+ /.test(line));
  expect(first).toBe('COPY --chmod=755 --from=split /photo-files/ /usr/share/nginx/html/');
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

// By name, because the photos are in that folder by then: and before the site, which has an index.html.
it("the base image's two pages are removed by name, after the photos and before the site", () => {
  const removal =
    'RUN rm /usr/share/nginx/html/index.html /usr/share/nginx/html/50x.html && chown -R root:root /etc/nginx';
  expect(finalStage).toContain(removal);
  expect(finalStage.indexOf(removal)).toBeLessThan(
    finalStage.indexOf('COPY --chmod=755 --from=split /site/ /usr/share/nginx/html/'),
  );
  expect(finalStage.join('\n')).not.toContain('rm -rf');
});

it("the server's configuration is given to root, which the base image gives to the server's own user", () => {
  expect(dockerfile.join('\n')).toContain('&& chown -R root:root /etc/nginx');
});

it('the release image is the candidate and one file, copied from a context that holds nothing else', () => {
  const release = lines('docker/Dockerfile.release').filter((line) => /^[A-Z]+ /.test(line));
  expect(release).toEqual([
    'ARG CANDIDATE',
    'FROM ${CANDIDATE}',
    'COPY --chmod=755 summary.json /usr/share/nginx/html/quality/summary.json',
  ]);
});
