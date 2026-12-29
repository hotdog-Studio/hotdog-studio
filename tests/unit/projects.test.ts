import { describe, expect, it } from 'vitest';
import {
  leadScreenshot,
  projectEntry,
  projectHref,
  projectSource,
  projectSourceLabel,
  sortProjects,
  type ProjectLike,
} from '../../src/lib/projects';

const p = (id: string, order: number, name = id): ProjectLike => ({ id, data: { name, order } });
const ids = (projects: readonly ProjectLike[]) => projects.map((project) => project.id);

describe('projectHref', () => {
  it('links to the project under /projects', () => {
    expect(projectHref('cli-scroll-menu')).toBe('/projects/cli-scroll-menu');
  });
});

describe('sortProjects', () => {
  it('sorts by order, lowest first, whatever the ids and names', () => {
    expect(ids(sortProjects([p('alpha', 3), p('beta', 1), p('gamma', 2)]))).toEqual([
      'beta',
      'gamma',
      'alpha',
    ]);
  });
  it('sorts orders as numbers, negative and zero included', () => {
    expect(ids(sortProjects([p('a', 10), p('b', -1), p('c', 0), p('d', 2)]))).toEqual([
      'b',
      'c',
      'd',
      'a',
    ]);
  });
  it('breaks a tie on order by name, as a British reader would sort it', () => {
    const sorted = sortProjects([p('b', 1, 'Zebra'), p('a', 1, 'apple'), p('c', 1, 'Éclair')]);
    expect(sorted.map((project) => project.data.name)).toEqual(['apple', 'Éclair', 'Zebra']);
  });
  it('returns a new list and leaves the one it was given alone', () => {
    const given = [p('a', 2), p('b', 1)];
    const sorted = sortProjects(given);
    expect(ids(given)).toEqual(['a', 'b']);
    expect(sorted).not.toBe(given);
  });
  it('hands back the entries it was given, with every other field', () => {
    const entry = { ...p('a', 1), body: 'kept' };
    expect(sortProjects([entry])[0]).toBe(entry);
  });
});

describe('projectSourceLabel and projectSource', () => {
  it('call a project with a repo open source', () => {
    expect(projectSourceLabel('https://github.com/example/x')).toBe('Open source');
    expect(projectSource('https://github.com/example/x')).toBe('public');
  });
  it('call a project without one private', () => {
    expect(projectSourceLabel(undefined)).toBe('Private source');
    expect(projectSource(undefined)).toBe('private');
  });
});

describe('projectEntry', () => {
  const shot = { src: '/lead.png', width: 1600, height: 1000, format: 'png' } as const;
  const other = { ...shot, src: '/other.png' };
  const given = (repo?: string) => ({
    id: 'tide-tracker',
    data: {
      name: 'Tide Tracker',
      kind: 'Command-line tool',
      repo,
      screenshots: [{ src: shot }, { src: other }],
    },
  });

  it('says of a project what its cartridge shows: its lead screenshot, cut from the corner', () => {
    expect(projectEntry(given('https://github.com/example/x'))).toEqual({
      name: 'Tide Tracker',
      href: '/projects/tide-tracker',
      kind: 'Command-line tool',
      badge: 'Open source',
      cover: shot,
      coverIsShot: false,
    });
  });
  it('calls one without a repo private', () => {
    expect(projectEntry(given()).badge).toBe('Private source');
  });
});

describe('leadScreenshot', () => {
  it('is the first screenshot', () => {
    expect(leadScreenshot(['one', 'two'])).toBe('one');
  });
  it('throws on an empty list, which the schema never lets through', () => {
    expect(() => leadScreenshot([])).toThrow('A project has at least one screenshot');
  });
});
