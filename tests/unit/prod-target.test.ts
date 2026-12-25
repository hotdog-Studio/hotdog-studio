import { describe, expect, it } from 'vitest';
import { readTarget } from '../../scripts/prod/target';

describe('readTarget', () => {
  it('with nothing set, the candidate is started here, and an empty variable is nothing set', () => {
    expect(readTarget({})).toEqual({ kind: 'local' });
    expect(readTarget({ TARGET_URL: '', CANDIDATE_NETWORK: '  ' })).toEqual({ kind: 'local' });
  });

  it('TARGET_URL names a site that somebody else runs, by its origin', () => {
    expect(readTarget({ TARGET_URL: 'https://hotdog.studio/' })).toEqual({
      kind: 'url',
      url: 'https://hotdog.studio',
    });
    expect(readTarget({ TARGET_URL: ' http://127.0.0.1:8088 ' })).toEqual({
      kind: 'url',
      url: 'http://127.0.0.1:8088',
    });
  });

  it.each([
    ['hotdog.studio', 'which is not an http or https address'],
    ['ftp://hotdog.studio', 'which is not an http or https address'],
    [
      'https://hotdog.studio/about',
      "give the site's address with no path, as in https://hotdog.studio",
    ],
    [
      'https://hotdog.studio/?x=1',
      "give the site's address with no path, as in https://hotdog.studio",
    ],
    [
      'https://hotdog.studio/#about',
      "give the site's address with no path, as in https://hotdog.studio",
    ],
  ])('refuses the TARGET_URL %s', (url, why) => {
    expect(() => readTarget({ TARGET_URL: url })).toThrow(why);
  });

  it('CANDIDATE_NETWORK names a Docker network to start the candidate on', () => {
    expect(readTarget({ CANDIDATE_NETWORK: 'ci' })).toEqual({ kind: 'network', network: 'ci' });
  });

  it.each(['bridge', 'host', 'none'])(
    "refuses Docker's own network %s, where no container finds another by name",
    (network) => {
      expect(() => readTarget({ CANDIDATE_NETWORK: network })).toThrow(
        `CANDIDATE_NETWORK is "${network}", one of Docker's own networks`,
      );
    },
  );

  it('refuses both at once: one tests a running site and the other starts one', () => {
    expect(() =>
      readTarget({ TARGET_URL: 'https://hotdog.studio', CANDIDATE_NETWORK: 'ci' }),
    ).toThrow('Set TARGET_URL or CANDIDATE_NETWORK, not both');
  });
});
