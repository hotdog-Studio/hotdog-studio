// scripts/ci-version.sh, run in throwaway repositories of its own. The pipeline gives every release
// the number that it prints, so a wrong one is a tag that cannot be taken back.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const SCRIPT = resolve('scripts/ci-version.sh').replaceAll('\\', '/');

/**
 * The bash that comes with git. On Windows the first `bash` on the path can be another system's,
 * which knows nothing of this machine's repositories.
 */
function bashOfGit(): string {
  if (process.platform !== 'win32') return 'bash';
  // <git>/mingw64/libexec/git-core
  const core = execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim();
  return resolve(core, '../../..', 'bin/bash.exe');
}
const BASH = bashOfGit();

const folder = mkdtempSync(join(tmpdir(), 'ci-version-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

// Nothing of this machine's git settings reaches the repositories: no signing, no hooks, no
// template folder and no name of a default branch. Neither does a GIT_DIR, which a hook that runs
// these tests would have set.
const config = join(folder, 'gitconfig');
writeFileSync(config, '[user]\n\tname = Tester\n\temail = tester@example.invalid\n');
const env: NodeJS.ProcessEnv = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !/^(GIT_|BASH_ENV$)/i.test(name)),
  ),
  HOME: folder,
  XDG_CONFIG_HOME: folder,
  GIT_CONFIG_GLOBAL: config,
  GIT_CONFIG_NOSYSTEM: '1',
};

/** A repository with one commit per message given, the first of them the root. */
function repository(...messages: string[]) {
  const directory = mkdtempSync(join(folder, 'repository-'));
  let minute = 0;
  const git = (...args: string[]): string => {
    // A minute apart, so that no two tags or commits are of one age.
    const date = new Date(Date.UTC(2026, 0, 1, 0, (minute += 1))).toISOString();
    return execFileSync('git', args, {
      cwd: directory,
      env: { ...env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
      encoding: 'utf8',
    }).trim();
  };
  git('init', '--quiet', '--template=');
  git('symbolic-ref', 'HEAD', 'refs/heads/main');
  const commit = (...more: string[]): void => {
    for (const message of more) git('commit', '--quiet', '--allow-empty', '-m', message);
  };
  const tag = (name: string): void => void git('tag', '-a', name, '-m', name);
  commit(...messages);
  const version = (...args: string[]) => {
    const run = spawnSync(BASH, [SCRIPT, ...args], { cwd: directory, env, encoding: 'utf8' });
    if (run.error) throw run.error;
    return { code: run.status, out: run.stdout.trim(), error: run.stderr.trim() };
  };
  return { directory, git, commit, tag, version };
}

/** What the script prints for the commits made on top of v1.2.3. */
function after(...messages: string[]) {
  const made = repository('chore: start');
  made.tag('v1.2.3');
  made.commit(...messages);
  return made.version();
}

const prints = (out: string) => ({ code: 0, out, error: '' });

describe('scripts/ci-version.sh', { timeout: 60_000 }, () => {
  it.each([
    'fix: a',
    'chore: a',
    'docs(readme): a',
    'a subject with no type',
    'feature: not the type feat',
  ])('takes "%s" for a patch', (message) => expect(after(message)).toEqual(prints('1.2.4')));

  it.each(['feat: a', 'feat(photos): a'])('takes "%s" for a minor version', (message) =>
    expect(after(message)).toEqual(prints('1.3.0')),
  );

  it.each([
    'feat!: a',
    'fix(scope)!: a',
    'fix: a\n\nBREAKING CHANGE: the addresses moved',
    'fix: a\n\nWhy it moved.\n\nBREAKING-CHANGE: the addresses moved',
  ])('takes "%s" for a major version', (message) =>
    expect(after(message)).toEqual(prints('2.0.0')),
  );

  it('does not take prose that mentions a breaking change for one', () => {
    const message = 'fix: a\n\nThis is no BREAKING CHANGE: nothing moved.\nbreaking change: no.';
    expect(after(message)).toEqual(prints('1.2.4'));
  });

  it('takes one step for a build, and the biggest of its commits says which', () => {
    expect(after('fix: a', 'feat: b', 'fix: c')).toEqual(prints('1.3.0'));
    expect(after('feat: a', 'fix!: b', 'feat: c')).toEqual(prints('2.0.0'));
  });

  // git log lists the newest first, so these lie after the breaking commit in what the script reads.
  // More than a pipe holds: a script that stopped reading at the breaking commit would end git with a
  // broken pipe, and print nothing.
  it('reads on to the end of a long history below a breaking commit, and stays with the major', () => {
    const long = `\n\n${'a long body '.repeat(2500)}`;
    const history = ['feat: a', 'fix: b', 'chore: c', 'docs: d', 'feat: e', 'fix: f'];
    expect(after(...history.map((subject) => subject + long), 'feat!: the newest')).toEqual(
      prints('2.0.0'),
    );
  });

  it('skips a merge commit, which carries no type of its own', () => {
    const made = repository('chore: start');
    made.tag('v1.2.3');
    made.git('checkout', '--quiet', '-b', 'side');
    made.commit('fix: on the side');
    made.git('checkout', '--quiet', 'main');
    made.git('merge', '--quiet', '--no-ff', '-m', 'feat!: merge the side', 'side');
    expect(made.version()).toEqual(prints('1.2.4'));
  });

  // The photos are not in git, so a new build of the same commit can hold other photos.
  it('gives a HEAD that sits on the newest tag the next patch, and never the number of the tag', () => {
    const made = repository('chore: start', 'feat: a');
    made.tag('v1.3.0');
    expect(made.version()).toEqual(prints('1.3.1'));
  });

  it('counts from the newest of the tags that one commit has, by number and not by spelling', () => {
    const made = repository('chore: start');
    made.tag('v1.10.0');
    made.tag('v1.9.0');
    expect([made.version(), made.version('--base')]).toEqual([prints('1.10.1'), prints('v1.10.0')]);
    made.commit('feat: a');
    expect(made.version()).toEqual(prints('1.11.0'));
  });

  it('counts from the newest tag that HEAD can reach', () => {
    const made = repository('chore: start');
    made.tag('v0.1.0');
    made.commit('feat: a');
    made.tag('v0.2.0');
    made.git('checkout', '--quiet', '-b', 'side', 'v0.1.0');
    made.commit('fix: b');
    expect(made.version()).toEqual(prints('0.1.1'));
  });

  it('passes over a tag that is not v<major>.<minor>.<patch>', () => {
    const made = repository('chore: start');
    made.tag('v1.2.3');
    made.commit('fix: a');
    for (const name of ['v2', 'v2.0.0-rc1', 'vNext', '9.9.9']) made.tag(name);
    expect(made.version()).toEqual(prints('1.2.4'));
  });

  it('gives no version where no tag is reachable, and says what to do', () => {
    const made = repository('chore: start', 'feat: a');
    expect(made.version()).toEqual({
      code: 1,
      out: '',
      error:
        "no v<major>.<minor>.<patch> tag is reachable from HEAD - seed one first (see README, 'Versions')",
    });
  });

  it('names with --base the tag that it counts from, or says that there is none', () => {
    const made = repository('chore: start');
    expect(made.version('--base')).toEqual(prints('(none)'));
    made.tag('v0.4.0');
    made.commit('feat: a');
    expect(made.version('--base')).toEqual(prints('v0.4.0'));
  });

  // The pipeline releases only where the two are the same tag: a commit that does not come after the
  // newest one would put older code on the server.
  describe('with --newest, beside --base', () => {
    /** v0.2.0, a fix released as v0.2.1, a feature released as v0.3.0. */
    function released() {
      const made = repository('chore: start');
      made.tag('v0.2.0');
      made.commit('fix: a');
      made.tag('v0.2.1');
      made.commit('feat: b');
      made.tag('v0.3.0');
      return made;
    }
    const asked = (made: ReturnType<typeof repository>) => [
      made.version(),
      made.version('--base'),
      made.version('--newest'),
    ];

    it('names a higher tag than the one an old commit is counted from, whether or not that commit would take a free number', () => {
      const made = released();
      made.git('checkout', '--quiet', 'v0.2.1');
      // v0.2.2 is free, so nothing but the newest tag says that this is an old commit.
      expect(asked(made)).toEqual([prints('0.2.2'), prints('v0.2.1'), prints('v0.3.0')]);
      made.git('checkout', '--quiet', 'v0.2.0');
      expect(asked(made)).toEqual([prints('0.2.1'), prints('v0.2.0'), prints('v0.3.0')]);
    });

    it("names the tag that is counted from where HEAD is the newest tag's own commit, or comes after it", () => {
      const made = released();
      expect(asked(made)).toEqual([prints('0.3.1'), prints('v0.3.0'), prints('v0.3.0')]);
      made.commit('fix: c');
      expect(asked(made)).toEqual([prints('0.3.1'), prints('v0.3.0'), prints('v0.3.0')]);
    });

    it('takes the highest by number, of three parts alone, on whatever branch it is', () => {
      const made = repository('chore: start');
      made.tag('v1.9.0');
      made.git('checkout', '--quiet', '-b', 'side');
      made.commit('fix: a');
      for (const name of ['v1.10.0', 'v2', 'v3.0.0-rc1']) made.tag(name);
      made.git('checkout', '--quiet', 'main');
      expect([made.version('--base'), made.version('--newest')]).toEqual([
        prints('v1.9.0'),
        prints('v1.10.0'),
      ]);
    });

    it('says that there is none in a repository with no tag', () => {
      const made = repository('chore: start', 'feat: a');
      expect([made.version('--base'), made.version('--newest')]).toEqual([
        prints('(none)'),
        prints('(none)'),
      ]);
    });
  });

  it('replays a history with --replay, with the major pinned, from the root or from a commit', () => {
    const made = repository('chore: start', 'feat: a', 'fix: b', 'fix!: c', 'docs: d');
    expect(made.version('--replay', '1')).toEqual(prints('1.2.1'));
    expect(made.version('--replay', '3', made.git('rev-parse', 'HEAD~3'))).toEqual(prints('3.1.1'));
  });

  it('can be called from a folder below the root', () => {
    const made = repository('chore: start');
    made.tag('v1.0.0');
    const below = join(made.directory, 'below');
    mkdirSync(below);
    const run = spawnSync(BASH, [SCRIPT], { cwd: below, env, encoding: 'utf8' });
    expect([run.status, run.stdout.trim()]).toEqual([0, '1.0.1']);
  });

  it('refuses an option that it does not know', () => {
    const made = repository('chore: start');
    const { code, out, error } = made.version('--next');
    expect([code, out]).toEqual([2, '']);
    expect(error).toContain('[--base | --newest | --replay <major> [<from-commit>]]');
  });
});
