import { describe, expect, it } from 'vitest';
import {
  assertNoSlugClash,
  otherSideProjects,
  sideProjectHref,
  sideProjectItems,
  sideProjectSourceLabel,
} from '../../src/lib/side-projects';

const study = (id: string, title: string, summary: string, order?: number) => ({
  id,
  data: { title, summary, order },
});
const project = (id: string, name: string, summary: string, order: number) => ({
  id,
  data: { name, summary, order },
});
const tide = project('tide', 'Tide Tracker', 'A tide table.', 1);
const plant = project('plant', 'Plant Pal', 'Waters the ferns.', 2);
const names = (items: readonly { name: string }[]) => items.map((item) => item.name);

describe('sideProjectItems', () => {
  it('lists the case studies first, then the side projects, each with its summary and its page here', () => {
    const studies = [
      study('second', 'Second study', 'About the second.', 2),
      study('first', 'First study', 'About the first.', 1),
    ];
    expect(sideProjectItems(studies, [tide])).toEqual([
      { name: 'First study', description: 'About the first.', href: '/side-projects/first' },
      { name: 'Second study', description: 'About the second.', href: '/side-projects/second' },
      { name: 'Tide Tracker', description: 'A tide table.', href: '/side-projects/tide' },
    ]);
  });
  it('puts a case study with no order after the numbered ones', () => {
    const studies = [
      study('loose', 'Loose study', 'No order.'),
      study('first', 'First study', 'Ordered.', 1),
    ];
    expect(names(sideProjectItems(studies, []))).toEqual(['First study', 'Loose study']);
  });
  it('puts the side projects by order, lowest first, whatever their names and file names', () => {
    const last = project('a', 'Aardvark', 'Last.', 9);
    expect(names(sideProjectItems([], [last, plant, tide]))).toEqual([
      'Tide Tracker',
      'Plant Pal',
      'Aardvark',
    ]);
  });
  it('breaks a tie of order by name, as en-GB sorts it', () => {
    const tied = [
      project('1', 'Zebra', 'Z.', 1),
      project('2', 'apple', 'A.', 1),
      project('3', '\u00c9clair', 'E.', 1),
    ];
    expect(names(sideProjectItems([], tied))).toEqual(['apple', '\u00c9clair', 'Zebra']);
  });
  it('lists the case studies before every side project, whatever their orders', () => {
    const late = study('late', 'Late study', 'Ordered last.', 99);
    expect(names(sideProjectItems([late], [tide]))).toEqual(['Late study', 'Tide Tracker']);
  });
  it('is empty when there is nothing to list', () => {
    expect(sideProjectItems([], [])).toEqual([]);
  });
});

describe('otherSideProjects', () => {
  it('is every entry but the page\u2019s own, in the order of the list', () => {
    const items = sideProjectItems([study('s', 'Study', 'S.', 1)], [tide, plant]);
    expect(names(otherSideProjects(items, 'tide'))).toEqual(['Study', 'Plant Pal']);
    expect(names(otherSideProjects(items, 's'))).toEqual(['Tide Tracker', 'Plant Pal']);
  });
});

describe('sideProjectHref', () => {
  it('is the page under /side-projects', () => {
    expect(sideProjectHref('tide')).toBe('/side-projects/tide');
  });
});

describe('assertNoSlugClash', () => {
  it('passes while no slug is in both collections', () => {
    expect(() => assertNoSlugClash(['study'], ['tide', 'plant'])).not.toThrow();
  });
  it('throws for a slug in both, naming it and both collections', () => {
    expect(() => assertNoSlugClash(['study', 'tide'], ['plant', 'tide'])).toThrow(
      'The slug "tide" is in both case-studies and side-projects. Rename one of the two files: each would be the page /side-projects/tide',
    );
  });
});

describe('sideProjectSourceLabel', () => {
  const REPO = 'https://github.com/example/tide';
  it.each([
    [REPO, 'MIT', 'Open source'],
    [REPO, undefined, 'Public source'],
    [undefined, undefined, 'Private source'],
  ])('repo=%s with licence=%s reads %s', (repo, licence, label) => {
    expect(sideProjectSourceLabel(repo, licence)).toBe(label);
  });
});
