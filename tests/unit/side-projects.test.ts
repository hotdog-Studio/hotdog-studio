import { describe, expect, it } from 'vitest';
import {
  assertNoSlugClash,
  sideProjectHref,
  sideProjectItems,
  sideProjectSourceLabel,
} from '../../src/lib/side-projects';

// What astro:content makes of a picture named in front matter.
const picture = (src: string) => ({ src, width: 1600, height: 1000, format: 'png' as const });
const study = (id: string, title: string, summary: string, order?: number) => ({
  id,
  data: { title, summary, order, source: 'private' as const, stack: ['Cypress'] },
});
const project = (id: string, name: string, summary: string, order: number) => ({
  id,
  data: {
    name,
    summary,
    order,
    kind: 'Command-line tool',
    tagline: `${name}, in a line.`,
    stack: ['Go', 'Make'],
  },
});
const REPO = 'https://github.com/example/tide';
const tide = project('tide', 'Tide Tracker', 'A tide table.', 1);
const plant = project('plant', 'Plant Pal', 'Waters the ferns.', 2);
const names = (items: readonly { name: string }[]) => items.map((item) => item.name);

describe('sideProjectItems', () => {
  it('lists case studies and side projects as one, each with its summary and its page here', () => {
    const studies = [
      study('second', 'Second study', 'About the second.', 3),
      study('first', 'First study', 'About the first.', 2),
    ];
    expect(
      sideProjectItems(studies, [tide]).map(({ name, description, href }) => ({
        name,
        description,
        href,
      })),
    ).toEqual([
      { name: 'Tide Tracker', description: 'A tide table.', href: '/side-projects/tide' },
      { name: 'First study', description: 'About the first.', href: '/side-projects/first' },
      { name: 'Second study', description: 'About the second.', href: '/side-projects/second' },
    ]);
  });
  it('puts a case study with no order after the numbered ones', () => {
    const studies = [
      study('loose', 'Loose study', 'No order.'),
      study('first', 'First study', 'Ordered.', 1),
    ];
    expect(names(sideProjectItems(studies, []))).toEqual(['First study', 'Loose study']);
  });
  it('orders the entries with no order by name, after the numbered ones', () => {
    const studies = [study('z', 'Zeta study', 'Z.'), study('a', 'Alpha study', 'A.')];
    expect(names(sideProjectItems(studies, [tide]))).toEqual([
      'Tide Tracker',
      'Alpha study',
      'Zeta study',
    ]);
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
  it('shows a case study between two side projects when its order is between theirs', () => {
    const middle = study('middle', 'Middle study', 'Ordered between.', 2);
    const last = project('last', 'Last Project', 'Ordered last.', 3);
    expect(names(sideProjectItems([middle], [last, tide]))).toEqual([
      'Tide Tracker',
      'Middle study',
      'Last Project',
    ]);
  });
  it('breaks a tie between a case study and a side project by name', () => {
    const tied = [study('a', 'Zebra study', 'Z.', 1), study('b', 'Apple study', 'A.', 1)];
    expect(names(sideProjectItems(tied, [tide]))).toEqual([
      'Apple study',
      'Tide Tracker',
      'Zebra study',
    ]);
  });
  it('counts an order of 0 as a number', () => {
    const none = study('none', 'No order', 'None.');
    const zero = study('zero', 'Zero', 'First.', 0);
    expect(names(sideProjectItems([none, zero], [tide]))).toEqual([
      'Zero',
      'Tide Tracker',
      'No order',
    ]);
  });
  it('is empty when there is nothing to list', () => {
    expect(sideProjectItems([], [])).toEqual([]);
  });
});

describe('sideProjectItems: what a cartridge of the list shows', () => {
  const only = <T>(items: readonly T[]): T => {
    expect(items).toHaveLength(1);
    return items[0] as T;
  };

  it('takes a side project\u2019s kind, and gives a case study none', () => {
    expect(only(sideProjectItems([], [tide])).kind).toBe('Command-line tool');
    expect(only(sideProjectItems([study('s', 'Study', 'S.')], [])).kind).toBeUndefined();
  });

  it('takes a side project\u2019s tagline and stack', () => {
    const item = only(sideProjectItems([], [tide]));
    expect([item.tagline, item.stack]).toEqual(['Tide Tracker, in a line.', ['Go', 'Make']]);
  });

  it('gives a case study its stack and no tagline', () => {
    const item = only(sideProjectItems([study('s', 'Study', 'S.')], []));
    expect([item.tagline, item.stack]).toEqual([undefined, ['Cypress']]);
  });

  it.each([
    ['public', 'Public source'],
    ['sanitized', 'Public edition'],
    ['private', 'Private source'],
  ] as const)('badges a %s case study as its page does: %s', (source, badge) => {
    const one = { id: 's', data: { title: 'Study', summary: 'S.', source, stack: ['Go'] } };
    expect(only(sideProjectItems([one], [])).badge).toBe(badge);
  });

  it.each([
    [REPO, 'MIT', 'Open source'],
    [REPO, undefined, 'Public source'],
    [undefined, undefined, 'Private source'],
  ])(
    'badges a side project with repo=%s and licence=%s as its page does',
    (repo, licence, badge) => {
      const one = { id: 'p', data: { ...tide.data, repo, licence } };
      expect(only(sideProjectItems([], [one])).badge).toBe(badge);
    },
  );

  const own = picture('/own.png');
  const lead = picture('/lead.png');
  const screenshots = [{ src: lead }, { src: picture('/second.png') }];

  it.each([
    ['its cover', { cover: own }, own, false],
    ['its cover, over its screenshots', { cover: own, screenshots }, own, false],
    ['its lead screenshot when it has no cover', { screenshots }, lead, true],
    ['nothing when it has neither', {}, undefined, false],
  ])('pictures a side project with %s', (_, extra, cover, coverIsShot) => {
    const item = only(sideProjectItems([], [{ id: 'p', data: { ...tide.data, ...extra } }]));
    expect([item.cover, item.coverIsShot]).toEqual([cover, coverIsShot]);
  });

  it('pictures a case study with its cover, or with nothing', () => {
    const plain = study('s', 'Study', 'S.');
    const covered = { id: 's', data: { ...plain.data, cover: own } };
    expect(only(sideProjectItems([covered], [])).cover).toEqual(own);
    expect(only(sideProjectItems([covered], [])).coverIsShot).toBe(false);
    expect(only(sideProjectItems([plain], [])).cover).toBeUndefined();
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
  it.each([
    [REPO, 'MIT', 'Open source'],
    [REPO, undefined, 'Public source'],
    [undefined, undefined, 'Private source'],
  ])('repo=%s with licence=%s reads %s', (repo, licence, label) => {
    expect(sideProjectSourceLabel(repo, licence)).toBe(label);
  });
});
