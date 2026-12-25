import { describe, expect, it } from 'vitest';
import { sideProjectItems } from '../../src/lib/side-projects';

const study = (id: string, title: string, summary: string, order?: number) => ({
  id,
  data: { title, summary, order },
});
const tide = {
  name: 'Tide Tracker',
  description: 'A tide table.',
  repo: 'https://github.com/example/tide-tracker',
};
const plant = {
  name: 'Plant Pal',
  description: 'Waters the ferns.',
  repo: 'https://github.com/example/plant-pal',
};

describe('sideProjectItems', () => {
  it('lists the case studies first, by order, each with its title, summary and page', () => {
    const studies = [
      study('second', 'Second study', 'About the second.', 2),
      study('first', 'First study', 'About the first.', 1),
    ];
    expect(sideProjectItems(studies, [tide])).toEqual([
      { name: 'First study', description: 'About the first.', href: '/side-projects/first' },
      { name: 'Second study', description: 'About the second.', href: '/side-projects/second' },
      {
        name: 'Tide Tracker',
        description: 'A tide table.',
        href: 'https://github.com/example/tide-tracker',
      },
    ]);
  });
  it('puts a case study with no order after the numbered ones', () => {
    const studies = [
      study('loose', 'Loose study', 'No order.'),
      study('first', 'First study', 'Ordered.', 1),
    ];
    expect(sideProjectItems(studies, []).map((item) => item.name)).toEqual([
      'First study',
      'Loose study',
    ]);
  });
  it('keeps the projects in the order given, not by name', () => {
    expect(sideProjectItems([], [tide, plant]).map((item) => item.name)).toEqual([
      'Tide Tracker',
      'Plant Pal',
    ]);
  });
  it('lists only the projects when there is no case study, as when every study is a draft', () => {
    expect(sideProjectItems([], [plant])).toEqual([
      {
        name: 'Plant Pal',
        description: 'Waters the ferns.',
        href: 'https://github.com/example/plant-pal',
      },
    ]);
  });
  it('is empty when there is nothing to list', () => {
    expect(sideProjectItems([], [])).toEqual([]);
  });
});
