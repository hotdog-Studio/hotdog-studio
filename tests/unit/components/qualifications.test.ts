import { describe, expect, it } from 'vitest';
import Qualifications from '../../../src/components/Qualifications.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const degree = { title: 'BSc Tides', issuer: 'Harbour College', period: '2011 to 2014' };
const certificate = { title: 'Buoy handling', issuer: 'Lighthouse Board', period: '2019' };
const render = (qualifications: readonly object[] = [degree, certificate]) =>
  renderHtml(Qualifications, { qualifications, no: 3, of: 4 });

describe('Qualifications', () => {
  it('is a section labelled by its heading, "Education and certificates"', async () => {
    const doc = await render();
    const section = doc.querySelector('section');
    const heading = section?.querySelector('h2');
    expect(textOf(heading)).toBe('Education and certificates');
    expect(heading?.id).toBe('qualifications-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('qualifications-heading');
  });

  // The heading first, so that a reader going from heading to heading hears the title and then the
  // rest; the stylesheet lifts the period above it.
  it('lists them in the order given, each a card: the title, the period in a tag, who gave it', async () => {
    const doc = await render();
    expect(
      [...doc.querySelectorAll('ol > li')].map((card) =>
        [...card.children].map((child) => [child.localName, textOf(child)]),
      ),
    ).toEqual([
      [
        ['h3', 'BSc Tides'],
        ['p', '2011 to 2014'],
        ['p', 'Harbour College'],
      ],
      [
        ['h3', 'Buoy handling'],
        ['p', '2019'],
        ['p', 'Lighthouse Board'],
      ],
    ]);
    expect([...doc.querySelectorAll('ol > li > .shelf-tag')].map(textOf)).toEqual([
      '2011 to 2014',
      '2019',
    ]);
    expect([...doc.querySelectorAll('ol > li > p.meta')].map(textOf)).toEqual([
      'Harbour College',
      'Lighthouse Board',
    ]);
    expect(doc.querySelector('ol .shelf-led')).toBeNull();
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list a list', async () => {
    const doc = await render();
    expect(doc.querySelector('ol')?.getAttribute('role')).toBe('list');
  });

  it('renders nothing when there are none', async () => {
    const doc = await render([]);
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
