import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildIdentity, candidateImage } from '../../scripts/image/tag';
import { parseQualitySummary } from '../../src/lib/quality-schema';
import {
  builtFiles,
  CONTAINER,
  docker,
  get,
  NO_CACHE,
  SECURITY,
  security,
} from '../container/site';

const SUMMARY = '/quality/summary.json';
const layersOf = (image: string): string[] =>
  JSON.parse(docker('image', 'inspect', '--format', '{{json .RootFS.Layers}}', image)) as string[];

describe('the release image', () => {
  // The first JSON the container serves: no candidate has a file of that type.
  it('serves the summary as JSON, gzipped for a client that takes gzip, never cached, with each security header once', async () => {
    const response = await get(SUMMARY, { headers: { 'Accept-Encoding': 'gzip' } });
    expect([
      response.status,
      response.headers.get('content-type'),
      response.headers.get('content-encoding'),
      response.headers.get('cache-control'),
      security(response),
    ]).toEqual([200, 'application/json', 'gzip', NO_CACHE, SECURITY]);
  });

  it('serves the summary that this run wrote, which /quality can read and which is of this build', async () => {
    const served = await (await get(SUMMARY)).text();
    expect(served).toBe(readFileSync('reports/quality/summary.json', 'utf8'));
    const summary = parseQualitySummary(JSON.parse(served));
    expect(summary?.build.number).toBe(buildIdentity(process.env).version);
  });

  // An image's id is new with every build on some machines, so the layers are what is compared.
  it.skipIf(CONTAINER === undefined)(
    'is the candidate, layer for layer, and one layer more',
    () => {
      const release = layersOf(docker('inspect', '--format', '{{.Image}}', CONTAINER ?? ''));
      const candidate = layersOf(candidateImage(process.env));
      expect(candidate.length).toBeGreaterThan(0);
      expect([release.slice(0, -1), release.length]).toEqual([candidate, candidate.length + 1]);
    },
  );

  it.skipIf(CONTAINER === undefined)(
    'holds the site in dist/ and one file more, the summary',
    () => {
      const held = docker(
        'exec',
        CONTAINER ?? '',
        'sh',
        '-c',
        'cd /usr/share/nginx/html && find . -type f',
      );
      expect(
        held
          .split('\n')
          .map((line) => line.slice(2))
          .sort(),
      ).toEqual([...builtFiles(), 'quality/summary.json'].sort());
    },
  );
});
