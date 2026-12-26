import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { confinement } from '../../scripts/prod/candidate';

const compose: unknown = parse(readFileSync('deploy/docker-compose.yml', 'utf8'));

describe('deploy/docker-compose.yml', () => {
  // Spec §10.3, key for key. A key added here, such as `ports`, is a decision for the spec first.
  it('the compose file is the one the spec gives: confined, on the proxy network, with no port of the machine', () => {
    expect(compose).toEqual({
      services: {
        'hotdog-studio': {
          image: 'hotdog-studio:${IMAGE_TAG:-latest}',
          container_name: 'hotdog-studio',
          restart: 'unless-stopped',
          read_only: true,
          tmpfs: ['/tmp'],
          cap_drop: ['ALL'],
          security_opt: ['no-new-privileges:true'],
          networks: ['proxy'],
        },
      },
      networks: { proxy: { external: true, name: '${PROXY_NETWORK:-npm_default}' } },
    });
  });

  it('the checks start the candidate as that file confines the site (spec §8.8)', () => {
    expect(confinement(compose, 'npm run test:prod')).toEqual([
      '--read-only',
      '--tmpfs',
      '/tmp',
      '--cap-drop',
      'ALL',
      '--security-opt',
      'no-new-privileges:true',
    ]);
  });

  it('a key that cannot be turned into a flag is refused, so the file cannot gain one that the checks run without', () => {
    expect(() =>
      confinement(
        { services: { 'hotdog-studio': { image: 'x', read_only: true, privileged: true } } },
        'npm run test:release',
      ),
    ).toThrow(
      'The compose file gives the service "privileged", and `npm run test:release` does not know how to start',
    );
    expect(() => confinement({ services: {} }, 'npm run test:prod')).toThrow(
      'The compose file has no service "hotdog-studio"',
    );
  });
});
