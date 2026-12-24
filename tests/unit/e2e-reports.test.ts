import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearEarlierReports, isEarlierE2eReport } from '../../scripts/e2e/reports';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'e2e-reports-'));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('isEarlierE2eReport', () => {
  it.each([
    ['e2e.xml', true], // the old Playwright report
    ['e2e-chrome.0f3a.xml', true],
    ['unit.xml', false],
    ['e2e-notes.txt', false],
    ['not-e2e.xml', false],
  ])('isEarlierE2eReport(%j) is %s', (fileName, expected) => {
    expect(isEarlierE2eReport(fileName)).toBe(expected);
  });
});

describe('clearEarlierReports', () => {
  it('removes earlier e2e reports and screenshots, and leaves the unit report', () => {
    mkdirSync(join(dir, 'junit'));
    for (const fileName of ['e2e.xml', 'e2e-chrome.0f3a.xml', 'unit.xml']) {
      writeFileSync(join(dir, 'junit', fileName), '');
    }
    mkdirSync(join(dir, 'cypress', 'chrome', 'screenshots'), { recursive: true });
    writeFileSync(join(dir, 'cypress', 'chrome', 'screenshots', 'a.png'), '');

    clearEarlierReports(dir);

    expect(readdirSync(join(dir, 'junit'))).toEqual(['unit.xml']);
    expect(existsSync(join(dir, 'cypress'))).toBe(false);
  });

  it('does nothing when there are no reports yet', () => {
    expect(() => clearEarlierReports(join(dir, 'missing'))).not.toThrow();
  });
});
