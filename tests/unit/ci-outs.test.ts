import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { bringBack, refuseWhatWouldBeLost, type Copied } from '../../scripts/ci/outs';

const made: string[] = [];

function folder(): string {
  const dir = mkdtempSync(join(tmpdir(), 'ci-outs-'));
  made.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function write(root: string, path: string, text = 'old\n'): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const read = (root: string, path: string): string => readFileSync(join(root, path), 'utf8');

/** The paths under `root` that were moved aside and are still there. */
const asides = (root: string): string[] =>
  readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((name) =>
    name.includes('.replaced-'),
  );

/** A folder that git knows as a repository, with a .gitignore of its own. */
function repository(): string {
  const root = folder();
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  write(root, '.gitignore', 'dist/\n.env*\nreports/\n');
  return root;
}

describe('refuseWhatWouldBeLost', () => {
  const SPELT = '--out removes what it names, so it takes a path spelt as the disk has it:';

  it('refuses a path typed in another letter case, where the file system does not tell the two apart', ({
    skip,
  }) => {
    const root = repository();
    write(root, 'src/kept.txt');
    write(root, 'reports/visual/kept.txt');
    skip(!existsSync(join(root, 'SRC')), 'this file system tells SRC from src');
    expect(() => refuseWhatWouldBeLost(['SRC'], root)).toThrow(`${SPELT} "SRC" is "src" there`);
    // Of a path that is not all there yet, the part that is.
    expect(() => refuseWhatWouldBeLost(['Src/new'], root)).toThrow(
      `${SPELT} "Src/new" is "src" there`,
    );
    // Before anything under reports/ is let through.
    expect(() => refuseWhatWouldBeLost(['reports/Visual'], root)).toThrow(
      `${SPELT} "reports/Visual" is "reports/visual" there`,
    );
    expect(read(root, 'src/kept.txt')).toBe('old\n');
  });

  it.each(['linked', 'reports/linked'])('refuses "%s", a link to a folder elsewhere', (out) => {
    const root = repository();
    const elsewhere = folder();
    write(elsewhere, 'kept.txt');
    mkdirSync(dirname(join(root, out)), { recursive: true });
    symlinkSync(elsewhere, join(root, out), 'junction');
    expect(() => refuseWhatWouldBeLost([out], root)).toThrow(`${SPELT} "${out}" is "`);
    expect(read(elsewhere, 'kept.txt')).toBe('old\n');
  });

  it('refuses a path whose real path cannot be read', () => {
    const root = repository();
    symlinkSync(join(root, 'gone'), join(root, 'dangling'), 'junction');
    expect(() => refuseWhatWouldBeLost(['dangling'], root)).toThrow(
      '--out could not be checked: "dangling" could not be read',
    );
  });

  it('refuses a path that git ignores, and one that holds an ignored file', () => {
    const root = repository();
    write(root, 'config/plain.txt');
    write(root, 'config/.env.local');
    expect(() => refuseWhatWouldBeLost(['dist'], root)).toThrow(
      '--out replaces what it names, and git ignores "dist", so no copy of it went into the container: only a path under reports/ may be replaced that way',
    );
    expect(() => refuseWhatWouldBeLost(['config'], root)).toThrow(
      '--out replaces what it names, and "config" holds config/.env.local, which git ignores, so no copy of that went into the container: name a narrower path',
    );
  });

  it('lets through a path under reports/, an ordinary folder, and a path that does not exist yet', () => {
    const root = repository();
    write(root, 'reports/visual/kept.txt');
    write(root, 'docs/plain.txt');
    const outs = ['reports', 'reports/visual', 'reports/none', 'docs', 'docs/plain.txt', 'new/one'];
    expect(() => refuseWhatWouldBeLost(outs, root)).not.toThrow();
  });
});

describe('bringBack', () => {
  type Copy = (out: string, into: string) => Promise<Copied>;

  const done: Copied = { code: 0, stderr: '' };
  const fails =
    (stderr: string): Copy =>
    () =>
      Promise.resolve({ code: 1, stderr });
  /** A copy of a folder that holds these files. */
  const arrives =
    (files: Record<string, string>): Copy =>
    (_out, into) => {
      for (const [name, text] of Object.entries(files)) write(into, name, text);
      return Promise.resolve(done);
    };

  /** A checkout, a temporary folder, and what was said while bringing `outs` back. */
  function run() {
    const root = folder();
    const temporary = folder();
    const said: string[] = [];
    const bring = (
      outs: string[],
      copy: Copy,
      interrupted: () => boolean = () => false,
      failed = false,
    ) =>
      bringBack(outs, {
        root,
        temporary,
        interrupted,
        failed,
        copy,
        say: (line) => said.push(line),
      });
    return { root, temporary, said, bring };
  }

  it('puts what arrived in place of what the checkout has, a folder or a file', async () => {
    const { root, temporary, said, bring } = run();
    write(root, 'docs/old.txt');
    write(root, 'notes.txt');
    const copy: Copy = (out, into) => {
      if (out !== 'notes.txt') return arrives({ 'new-é.txt': 'new\n' })(out, into);
      writeFileSync(into, 'new\n');
      return Promise.resolve(done);
    };
    expect(await bring(['docs', 'notes.txt', 'not/yet'], copy)).toBe(true);
    expect(readdirSync(join(root, 'docs'))).toEqual(['new-é.txt']);
    expect(read(root, 'notes.txt')).toBe('new\n');
    expect(read(root, 'not/yet/new-é.txt')).toBe('new\n');
    expect([said, readdirSync(temporary), asides(root)]).toEqual([[], [], []]);
  });

  it('keeps the checkout its path when the copy ends well and nothing has arrived', async () => {
    const { root, temporary, said, bring } = run();
    write(root, 'docs/old.txt');
    expect(await bring(['docs'], () => Promise.resolve(done))).toBe(false);
    expect(readdirSync(join(root, 'docs'))).toEqual(['old.txt']);
    expect(read(root, 'docs/old.txt')).toBe('old\n');
    expect(said).toEqual([
      expect.stringContaining('[in-image] could not bring back docs, which is left as it was: '),
    ]);
    expect([readdirSync(temporary), asides(root)]).toEqual([[], []]);
  });

  // Windows lets only some accounts make a link to a file.
  it.skipIf(process.platform === 'win32')('leaves a link in what arrived as it is', async () => {
    const { root, bring } = run();
    const copy: Copy = (_out, into) => {
      write(into, 'target.txt');
      symlinkSync('target.txt', join(into, 'link'));
      return Promise.resolve(done);
    };
    expect(await bring(['docs'], copy)).toBe(true);
    expect(readlinkSync(join(root, 'docs/link'))).toBe('target.txt');
  });

  it.each([
    'Error response from daemon: Could not find the file /work/docs in container 6aea64453541\n',
    'Error response from daemon: could not find the FILE /work/docs in container 6aea64453541\n',
  ])('removes a path that the container has not got, and says so: %s', async (stderr) => {
    const { root, temporary, said, bring } = run();
    write(root, 'docs/old.txt');
    expect(await bring(['docs'], fails(stderr))).toBe(true);
    expect(existsSync(join(root, 'docs'))).toBe(false);
    expect(said).toEqual(['[in-image] the command left no docs']);
    expect(readdirSync(temporary)).toEqual([]);
  });

  it('leaves a path as it was when its copy fails for any other reason, and says why', async () => {
    const { root, temporary, said, bring } = run();
    write(root, 'docs/old.txt');
    write(root, 'src/old.txt');
    // Half of it arrives, as when a disk fills, and the path after it is still brought back.
    const copy: Copy = (out, into) => {
      if (out !== 'docs') return arrives({ 'new.txt': 'new\n' })(out, into);
      write(into, 'half.txt');
      return Promise.resolve({ code: 1, stderr: 'copying\r\nno space left on device\r\n\r\n' });
    };
    expect(await bring(['docs', 'src'], copy)).toBe(false);
    expect(readdirSync(join(root, 'docs'))).toEqual(['old.txt']);
    expect(readdirSync(join(root, 'src'))).toEqual(['new.txt']);
    expect(said).toEqual([
      '[in-image] could not bring back docs, which is left as it was: no space left on device',
    ]);
    expect(readdirSync(temporary)).toEqual([]);
  });

  it('leaves a path as it was when a file is missing on this side of the copy', async () => {
    const { root, temporary, said, bring } = run();
    write(root, 'docs/old.txt');
    const failure = 'open /somewhere/arrival: no such file or directory';
    expect(await bring(['docs'], fails(`${failure}\n`))).toBe(false);
    expect(read(root, 'docs/old.txt')).toBe('old\n');
    expect(said).toEqual([
      `[in-image] could not bring back docs, which is left as it was: ${failure}`,
    ]);
    expect(readdirSync(temporary)).toEqual([]);
  });

  it('after an interruption brings back what is under reports/ and nothing else', async () => {
    const { root, temporary, said, bring } = run();
    write(root, 'reports/x/old.txt');
    write(root, 'docs/y/old.txt');
    const asked: string[] = [];
    const copy: Copy = (out, into) => {
      asked.push(out);
      return arrives({ 'new.txt': 'new\n' })(out, into);
    };
    expect(await bring(['reports/x', 'docs/y'], copy, () => true)).toBe(true);
    expect(asked).toEqual(['reports/x']);
    expect(readdirSync(join(root, 'reports/x'))).toEqual(['new.txt']);
    expect(readdirSync(join(root, 'docs/y'))).toEqual(['old.txt']);
    expect(said).toEqual(['[in-image] interrupted: docs/y is left as it was']);
    expect(readdirSync(temporary)).toEqual([]);
  });

  it('after a command that failed brings back what is under reports/ and nothing else', async () => {
    const { root, temporary, said, bring } = run();
    write(root, 'reports/x/old.txt');
    write(root, 'docs/y/old.txt');
    const asked: string[] = [];
    const copy: Copy = (out, into) => {
      asked.push(out);
      return arrives({ 'new.txt': 'new\n' })(out, into);
    };
    expect(await bring(['reports/x', 'docs/y'], copy, () => false, true)).toBe(true);
    expect(asked).toEqual(['reports/x']);
    expect(readdirSync(join(root, 'reports/x'))).toEqual(['new.txt']);
    expect(readdirSync(join(root, 'docs/y'))).toEqual(['old.txt']);
    expect(said).toEqual(['[in-image] the command failed: docs/y is left as it was']);
    expect(readdirSync(temporary)).toEqual([]);
  });

  it('says that it was interrupted, when the command that was cut off has also failed', async () => {
    const { root, said, bring } = run();
    write(root, 'docs/y/old.txt');
    expect(await bring(['docs/y'], arrives({ 'new.txt': 'new\n' }), () => true, true)).toBe(true);
    expect(said).toEqual(['[in-image] interrupted: docs/y is left as it was']);
  });

  it.each([
    ['its copy arrives', done],
    ['the container turns out not to have it', { code: 1, stderr: 'Could not find the file x' }],
  ])(
    'leaves a path as it was when the interruption comes while it is copied, and %s',
    async (_what, ending) => {
      const { root, temporary, said, bring } = run();
      write(root, 'docs/y/old.txt');
      let interrupted = false;
      const copy: Copy = (_out, into) => {
        interrupted = true;
        if (ending.code === 0) write(into, 'new.txt');
        return Promise.resolve(ending);
      };
      expect(await bring(['docs/y'], copy, () => interrupted)).toBe(true);
      expect(readdirSync(join(root, 'docs/y'))).toEqual(['old.txt']);
      expect(said).toEqual(['[in-image] interrupted: docs/y is left as it was']);
      expect(readdirSync(temporary)).toEqual([]);
    },
  );
});
