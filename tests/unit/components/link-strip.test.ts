import { describe, expect, it } from 'vitest';
import LinkStrip from '../../../src/components/LinkStrip.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const strip = {
  id: 'things',
  heading: 'Things I made',
  items: [
    {
      name: 'Tide Tracker',
      description: 'A command-line tide table for the east coast.',
      href: 'https://github.com/example/tide-tracker',
    },
    {
      name: 'Plant Pal',
      description: 'Reminds you to water the ferns.',
      href: '/products/plant-pal',
    },
  ],
};

describe('LinkStrip', () => {
  it('is a section labelled by the heading it is given', async () => {
    const doc = await renderHtml(LinkStrip, strip);
    const section = doc.querySelector('section');
    const heading = section?.querySelector('h2');
    expect(heading?.textContent).toBe('Things I made');
    expect(heading?.id).toBe('things-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('things-heading');
  });

  it('links each name to its address, in the order given', async () => {
    const doc = await renderHtml(LinkStrip, strip);
    const links = [...doc.querySelectorAll('section a')];
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Tide Tracker', 'https://github.com/example/tide-tracker'],
      ['Plant Pal', '/products/plant-pal'],
    ]);
  });

  it('lists each description with its own item', async () => {
    const doc = await renderHtml(LinkStrip, strip);
    const rows = [...doc.querySelectorAll('section li')];
    expect(
      rows.map((row) => [row.querySelector('a')?.textContent, row.querySelector('p')?.textContent]),
    ).toEqual([
      ['Tide Tracker', 'A command-line tide table for the east coast.'],
      ['Plant Pal', 'Reminds you to water the ferns.'],
    ]);
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list a list', async () => {
    const doc = await renderHtml(LinkStrip, strip);
    expect(doc.querySelector('section ul')?.getAttribute('role')).toBe('list');
  });

  it('renders nothing when there are no items', async () => {
    const doc = await renderHtml(LinkStrip, { ...strip, items: [] });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
