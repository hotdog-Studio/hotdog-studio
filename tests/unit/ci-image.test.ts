import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  baseImage,
  CI_PREFIX,
  ciImage,
  createArgs,
  outsToBring,
  parseInImageArgs,
  underReports,
} from '../../scripts/ci/image';

const dockerfile = readFileSync('docker/ci/Dockerfile', 'utf8');
const pinned = (
  JSON.parse(readFileSync('package.json', 'utf8')) as { devDependencies: Record<string, string> }
).devDependencies;

describe('the CI image', () => {
  it("starts from Cypress's own image at the version of Cypress the repository pins, and is named after it", () => {
    expect(baseImage(dockerfile)).toEqual({
      image: `cypress/included:${pinned['cypress']}`,
      version: pinned['cypress'],
    });
    expect(ciImage(dockerfile)).toBe(`hotdog-studio-ci:${pinned['cypress']}`);
  });

  it('refuses a Dockerfile that starts from a tag that moves, or from another image', () => {
    for (const from of [
      'FROM cypress/included:latest',
      'FROM cypress/included:16',
      'FROM node:26',
    ]) {
      expect(() => baseImage(`# a comment\n${from}\nWORKDIR /work\n`)).toThrow(
        'does not start FROM cypress/included:<a full version>',
      );
    }
  });

  it("takes WebKit's libraries from the version of playwright-webkit the repository pins, and says which image it is", () => {
    expect(dockerfile).toContain(
      `--package=playwright-webkit@${pinned['playwright-webkit']} playwright install-deps webkit`,
    );
    expect(dockerfile).toContain(`HOTDOG_CI_IMAGE=${baseImage(dockerfile).image}`);
  });

  it('reports nothing to anybody, and runs whatever it is given', () => {
    for (const setting of [
      'ASTRO_TELEMETRY_DISABLED=1',
      'CYPRESS_CRASH_REPORTS=0',
      'CYPRESS_COMMERCIAL_RECOMMENDATIONS=0',
    ]) {
      expect(dockerfile).toContain(setting);
    }
    expect(dockerfile).toMatch(/^ENTRYPOINT \[\]$/m);
  });
});

describe('the command line of in-image', () => {
  it('reads its options up to the first --, and the command after it, whatever the command holds', () => {
    expect(
      parseInImageArgs([
        '--docker',
        '--env',
        'BUILD_NUMBER=in-image',
        '--out',
        'reports',
        '--out',
        'cypress/visual/baselines',
        '--',
        'npm',
        'run',
        'verify',
        '--',
        '--allow-placeholders',
      ]),
    ).toEqual({
      docker: true,
      env: ['BUILD_NUMBER=in-image'],
      outs: ['reports', 'cypress/visual/baselines'],
      command: ['npm', 'run', 'verify', '--', '--allow-placeholders'],
    });
    expect(parseInImageArgs(['--', 'npm', 'run', 'lint'])).toEqual({
      docker: false,
      env: [],
      outs: [],
      command: ['npm', 'run', 'lint'],
    });
  });

  it.each([
    ['no command', ['--docker']],
    ['nothing after the --', ['--out', 'reports', '--']],
    ['an option it does not know', ['--mount', '.', '--', 'ls']],
    ['an option with no value', ['--out', '--', 'ls']],
  ])('refuses %s, and says how it is used', (_what, argv) => {
    expect(() => parseInImageArgs(argv)).toThrow('Usage: npm run in-image --');
  });

  // `--out` removes what it names before the container's copy arrives, so the repository itself and
  // git's own folder are refused with what lies outside. What git ignores is refused by the entry.
  it.each([
    '/etc',
    '../elsewhere',
    'reports/../../elsewhere',
    '..\\elsewhere',
    'C:\\elsewhere',
    'C:/elsewhere',
    '\\\\server\\share',
    '.',
    './',
    '.git',
    '.git/hooks',
    './.git',
    // The same folder, where a filesystem does not tell letter cases apart.
    '.GIT',
  ])(
    'refuses to copy back to "%s", which is not a path inside the repository that a run may replace',
    (out) => {
      expect(() => parseInImageArgs(['--out', out, '--', 'ls'])).toThrow(
        `--out takes a path inside the repository, not "${out}"`,
      );
    },
  );
});

describe('what an in-image run brings back', () => {
  it.each(['reports', 'reports/visual', './reports/junit/visual.xml', 'reports\\visual'])(
    'takes "%s" for a path under reports/',
    (out) => {
      expect(underReports(out)).toBe(true);
    },
  );

  it.each(['reportsx', 'docs/reports', 'cypress/visual/baselines'])(
    'takes "%s" for a path that is not under reports/',
    (out) => {
      expect(underReports(out)).toBe(false);
    },
  );

  it('is every --out path, and after an interruption only the reports', () => {
    const outs = ['reports/visual', 'cypress/visual/baselines'];
    expect(outsToBring(outs, false)).toEqual(['reports/visual', 'cypress/visual/baselines']);
    expect(outsToBring(outs, true)).toEqual(['reports/visual']);
  });
});

describe('the container of an in-image run', () => {
  const run = {
    docker: false,
    env: ['A=1'],
    outs: [],
    command: ['npm', 'run', 'lint'],
    image: 'hotdog-studio-ci:16.7.0',
    name: `${CI_PREFIX}ab12cd34`,
  };

  it('mounts nothing, installs its own node_modules, and hands the command over as it was given', () => {
    const args = createArgs({ ...run, network: undefined });
    expect(args).toEqual([
      'create',
      '--name',
      'hotdog-studio-ci-ab12cd34',
      '--init',
      '--env',
      'A=1',
      'hotdog-studio-ci:16.7.0',
      'bash',
      '-c',
      'npm ci --no-audit --no-fund && exec "$@"',
      'in-image',
      'npm',
      'run',
      'lint',
    ]);
    expect(args.join(' ')).not.toMatch(/--volume|--mount|-v /);
  });

  it("with --docker, joins the run's own network, says so to the harness, and mounts the engine's socket and nothing else", () => {
    const args = createArgs({ ...run, docker: true, network: 'hotdog-studio-ci-ab12cd34' });
    expect(args.slice(4, 10)).toEqual([
      '--network',
      'hotdog-studio-ci-ab12cd34',
      '--volume',
      '/var/run/docker.sock:/var/run/docker.sock',
      '--env',
      'CANDIDATE_NETWORK=hotdog-studio-ci-ab12cd34',
    ]);
    expect(args.filter((arg) => arg === '--volume')).toHaveLength(1);
  });
});
