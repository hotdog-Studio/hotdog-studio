import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { inCheckout } from '../../scripts/checkout';

describe('inCheckout', () => {
  let made: string;

  beforeEach(() => {
    made = mkdtempSync(join(tmpdir(), 'checkout-'));
  });

  afterEach(() => {
    rmSync(made, { recursive: true, force: true });
  });

  it('names a file under the folder it is given, as the disk spells that folder', () => {
    expect(inCheckout(join('a', 'b.txt'), made)).toBe(
      join(realpathSync.native(made), 'a', 'b.txt'),
    );
  });

  it('takes the working directory when it is given no folder', () => {
    expect(inCheckout('package.json')).toBe(
      join(realpathSync.native(process.cwd()), 'package.json'),
    );
  });

  it("gives back a path that is absolute already, which is not the checkout's to spell", () => {
    const absolute = join(made, 'program.cjs');
    expect(inCheckout(absolute, process.cwd())).toBe(absolute);
  });

  it('fails for a folder that is not there', () => {
    expect(() => inCheckout('a', join(made, 'missing'))).toThrow();
  });

  it.skipIf(process.platform !== 'win32')(
    'spells the drive letter as the disk does, in whichever case it is given',
    () => {
      const real = realpathSync.native(process.cwd());
      const expected = join(real, 'package.json');
      expect(inCheckout('package.json', real.charAt(0).toLowerCase() + real.slice(1))).toBe(
        expected,
      );
      expect(inCheckout('package.json', real.charAt(0).toUpperCase() + real.slice(1))).toBe(
        expected,
      );
    },
  );
});
