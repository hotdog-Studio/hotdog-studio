import { describe, expect, it } from 'vitest';
import {
  linkLine,
  linkProblems,
  linkReport,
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
    expect(linkLine(report(false))).toBe('links         4 links checked, 1 broken');
  });

  it('with the flag, names a link to a file the placeholder gate reports missing as a placeholder, counts it, and passes', () => {
    const allowed = report(true);
    expect([allowed.broken, allowed.placeholders]).toEqual([
      [],
      [{ url: CV, from: [`${CANDIDATE}/`, `${CANDIDATE}/about`] }],
    ]);
    expect([linkProblems(allowed), linkLine(allowed)]).toEqual([
      [],
      'links         4 links checked, 0 broken, 1 let through as a placeholder',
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

  it('fails when it checked no link, and says of a link that never answered that it did not', () => {
    expect(linkProblems(report(false, [], []))).toEqual(['checked no link']);
    expect(
      linkProblems(
        report(false, [], [link('https://gone.example/', 'BROKEN', 0, `${CANDIDATE}/`)]),
      ),
    ).toEqual([`https://gone.example/ did not answer (linked from ${CANDIDATE}/)`]);
  });
});
