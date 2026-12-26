import { describe, expect, it } from 'vitest';
import {
  linkLine,
  linkProblems,
  linkReport,
  turnedAwayLines,
  type CheckedLink,
} from '../../scripts/prod/link-report';

const CANDIDATE = 'http://127.0.0.1:8088';
const CV = `${CANDIDATE}/cv/a-cv.pdf`;
const link = (
  url: string,
  state: CheckedLink['state'],
  status: number,
  parent?: string,
): CheckedLink => ({ url, state, status, parent });
const FOUND = [
  link(`${CANDIDATE}/`, 'OK', 200),
  link(`${CANDIDATE}/about`, 'OK', 200, `${CANDIDATE}/`),
  link(`${CANDIDATE}/about`, 'OK', 200, `${CANDIDATE}/products`),
  link('https://github.com/hotdog-Studio', 'OK', 200, `${CANDIDATE}/`),
  link('https://www.linkedin.com/in/someone', 'SKIPPED', 0, `${CANDIDATE}/`),
  link(CV, 'BROKEN', 404, `${CANDIDATE}/`),
  link(CV, 'BROKEN', 404, `${CANDIDATE}/about`),
  // The 404 page that answers for the missing file is read as a page, and reported under itself.
  link(CV, 'BROKEN', 404, CV),
];
const report = (allowPlaceholders: boolean, missing = ['/cv/a-cv.pdf'], links = FOUND) =>
  linkReport(links, { candidate: CANDIDATE, missing, allowPlaceholders });

describe('the link gate', () => {
  it('counts each address once however many pages link to it, and does not count one it skipped', () => {
    expect([report(false).linksChecked, report(false).skipped]).toEqual([
      4,
      ['https://www.linkedin.com/in/someone'],
    ]);
  });

  it('fails for a broken link, and names every page that holds it', () => {
    expect(report(false).broken).toEqual([
      { url: CV, status: 404, from: [`${CANDIDATE}/`, `${CANDIDATE}/about`] },
    ]);
    expect(linkProblems(report(false))).toEqual([
      `${CV} answered 404 (linked from ${CANDIDATE}/, ${CANDIDATE}/about)`,
    ]);
    expect(linkLine(report(false))).toBe('links         4 links checked, 1 broken, 0 turned away');
  });

  it('with the flag, names a link to a file the placeholder gate reports missing as a placeholder, counts it, and passes', () => {
    const allowed = report(true);
    expect([allowed.broken, allowed.placeholders]).toEqual([
      [],
      [{ url: CV, from: [`${CANDIDATE}/`, `${CANDIDATE}/about`] }],
    ]);
    expect([linkProblems(allowed), linkLine(allowed)]).toEqual([
      [],
      'links         4 links checked, 0 broken, 0 turned away, 1 let through as a placeholder',
    ]);
  });

  it('lets nothing else through with the flag: not another broken link, and not the same path on another site', () => {
    const other = [
      ...FOUND,
      link(`${CANDIDATE}/no-such-page`, 'BROKEN', 404, `${CANDIDATE}/`),
      link('https://elsewhere.example/cv/a-cv.pdf', 'BROKEN', 404, `${CANDIDATE}/`),
    ];
    expect(report(true, ['/cv/a-cv.pdf'], other).broken.map(({ url }) => url)).toEqual([
      `${CANDIDATE}/no-such-page`,
      'https://elsewhere.example/cv/a-cv.pdf',
    ]);
    // Once the file is in the build, the placeholder gate reports nothing, and a link to it that breaks is broken.
    expect(report(true, []).broken.map(({ url }) => url)).toEqual([CV]);
  });

  // linkinator marks both as skipped: it cannot tell a good address from a bad one behind either.
  it('counts an address that was asked and turned the gate away apart from the links checked, and says what it answered', () => {
    const turned = report(
      true,
      ['/cv/a-cv.pdf'],
      [
        ...FOUND,
        link('https://walled.example/', 'SKIPPED', 403, `${CANDIDATE}/about`),
        link('https://shy.example/', 'SKIPPED', 999, `${CANDIDATE}/`),
        // Not asked for at all: an address that no program can ask, and one on the skip list.
        link('mailto:someone@hotdog.studio', 'SKIPPED', 0, `${CANDIDATE}/`),
        { ...link('https://www.linkedin.com/company/x', 'SKIPPED', 0), status: undefined },
      ],
    );
    expect([turned.linksChecked, turned.turnedAway, turned.broken]).toEqual([
      4,
      [
        { url: 'https://shy.example/', status: 999, from: [`${CANDIDATE}/`] },
        { url: 'https://walled.example/', status: 403, from: [`${CANDIDATE}/about`] },
      ],
      [],
    ]);
    expect(turned.skipped).toEqual([
      'https://www.linkedin.com/company/x',
      'https://www.linkedin.com/in/someone',
      'mailto:someone@hotdog.studio',
    ]);
    expect(linkLine(turned)).toContain('4 links checked, 0 broken, 2 turned away');
    expect(turnedAwayLines(turned)).toEqual([
      `TURNED AWAY, not counted as checked: https://shy.example/ answered 999 (linked from ${CANDIDATE}/)`,
      `TURNED AWAY, not counted as checked: https://walled.example/ answered 403 (linked from ${CANDIDATE}/about)`,
    ]);
  });

  it('says why it gave up on an address, in place of its answer alone, and keeps that in the report', () => {
    const slow = 'https://slow.example/';
    const gaveUp = report(
      false,
      [],
      [
        { ...link(slow, 'BROKEN', 429, `${CANDIDATE}/`), why: 'still answered 429 at try 3 of 3' },
        link(slow, 'BROKEN', 429, `${CANDIDATE}/about`),
      ],
    );
    const from = [`${CANDIDATE}/`, `${CANDIDATE}/about`];
    expect(gaveUp.broken).toEqual([
      { url: slow, status: 429, why: 'still answered 429 at try 3 of 3', from },
    ]);
    expect(linkProblems(gaveUp)).toEqual([
      `${slow} still answered 429 at try 3 of 3 (linked from ${from.join(', ')})`,
    ]);
  });

  it('fails when it checked no link, and says of a link that never answered that it did not', () => {
    expect(linkProblems(report(false, [], []))).toEqual(['checked no link']);
    expect(
      linkProblems(
        report(false, [], [link('https://gone.example/', 'BROKEN', 0, `${CANDIDATE}/`)]),
      ),
    ).toEqual([`https://gone.example/ did not answer (linked from ${CANDIDATE}/)`]);
  });
});
