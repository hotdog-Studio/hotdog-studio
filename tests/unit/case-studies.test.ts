import { describe, expect, it } from 'vitest';
import {
  caseStudyHref,
  sortCaseStudies,
  sourceLabel,
  type StudyLike,
} from '../../src/lib/case-studies';

const s = (id: string, data: Partial<StudyLike['data']> = {}): StudyLike => ({
  id,
  data: { title: id, ...data },
});
const ids = (studies: readonly StudyLike[]) => studies.map((study) => study.id);

describe('sortCaseStudies', () => {
  it('sorts by order, lowest first, then the studies with no order by title', () => {
    const studies = [s('zeta'), s('beta', { order: 2 }), s('alpha'), s('gamma', { order: 1 })];
    expect(ids(sortCaseStudies(studies))).toEqual(['gamma', 'beta', 'alpha', 'zeta']);
  });
  it('breaks ties on order by title, ignoring case', () => {
    const studies = [
      s('banana', { order: 1 }),
      s('cherry', { title: 'Cherry', order: 1 }),
      s('apple', { order: 1 }),
    ];
    expect(ids(sortCaseStudies(studies))).toEqual(['apple', 'banana', 'cherry']);
  });
  it('counts an order of 0 as numbered', () => {
    expect(ids(sortCaseStudies([s('a'), s('z', { order: 0 })]))).toEqual(['z', 'a']);
  });
  it('does not reorder the array it is given', () => {
    const studies = Object.freeze([s('b', { order: 2 }), s('a', { order: 1 })]);
    expect(ids(sortCaseStudies(studies))).toEqual(['a', 'b']);
    expect(ids(studies)).toEqual(['b', 'a']);
  });
  it('returns the study objects it was given, so a page keeps every other field', () => {
    const entry = { ...s('a', { order: 1 }), body: 'Hello' };
    const [first] = sortCaseStudies([entry]);
    expect(first).toBe(entry);
    // Reading `body` type-checks only while the element type survives the call.
    expect(first?.body).toBe('Hello');
  });
});

describe('sourceLabel', () => {
  it.each([
    ['public', 'Public'],
    ['sanitized', 'Public edition'],
    ['private', 'Private'],
  ] as const)('labels %s as %s', (source, label) => {
    expect(sourceLabel(source)).toBe(label);
  });
});

describe('caseStudyHref', () => {
  it('links to the study under /side-projects', () => {
    expect(caseStudyHref('fixture-public')).toBe('/side-projects/fixture-public');
  });
});
