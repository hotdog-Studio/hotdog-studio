import { describe, expect, it } from 'vitest';
import ShelfRail from '../../../src/components/ShelfRail.astro';
import { renderHtml } from '../../support/render';

const lights = [
  { id: 'spring-tides', name: 'Spring tides' },
  { id: 'neap-tides', name: 'Neap tides' },
  { id: 'slack-water', name: 'Slack water' },
];

const render = (given: typeof lights) => renderHtml(ShelfRail, { lights: given });

describe('ShelfRail', () => {
  it('is a navigation landmark of its own, holding a list that stays a list', async () => {
    const doc = await render(lights);
    expect(doc.querySelector('nav.shelf-rail')?.getAttribute('aria-label')).toBe(
      'Parts of this page',
    );
    const list = doc.querySelector('nav.shelf-rail > ul');
    // Safari drops the list role from a list with no bullets.
    expect([list?.getAttribute('class'), list?.getAttribute('role')]).toEqual([
      'bare-list',
      'list',
    ]);
  });

  it('links a light to each shelf it is given, in order, by its id and named', async () => {
    const doc = await render(lights);
    expect(
      [...doc.querySelectorAll('nav li > a')].map((link) => [
        link.getAttribute('href'),
        link.querySelector('span')?.textContent,
        link.textContent,
      ]),
    ).toEqual([
      ['#spring-tides', 'Spring tides', 'Spring tides'],
      ['#neap-tides', 'Neap tides', 'Neap tides'],
      ['#slack-water', 'Slack water', 'Slack water'],
    ]);
  });

  it('is there for two lights', async () => {
    const doc = await render(lights.slice(0, 2));
    expect(doc.querySelectorAll('nav li > a')).toHaveLength(2);
  });

  it.each([0, 1])('renders nothing for %i lights', async (count) => {
    const doc = await render(lights.slice(0, count));
    expect(doc.querySelector('nav, ul, a')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
