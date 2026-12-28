import { describe, expect, it } from 'vitest';
import Qualifications from '../../../src/components/Qualifications.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const degree = { title: 'BSc Tides', issuer: 'Harbour College', period: '2011 to 2014' };
const certificate = { title: 'Buoy handling', issuer: 'Lighthouse Board', period: '2019' };
const render = (qualifications: readonly object[] = [degree, certificate]) =>
  renderHtml(Qualifications, { qualifications });

describe('Qualifications', () => {
  it('is a section labelled by its heading, "Education and certificates"', async () => {
    const doc = await render();
    const section = doc.querySelector('section');
    const heading = section?.querySelector('h2');
    expect(textOf(heading)).toBe('Education and certificates');
    expect(heading?.id).toBe('qualifications-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('qualifications-heading');
  });

  it('lists them in the order given, each title at level 3 over its issuer and period', async () => {
    const doc = await render();
    expect(
      [...doc.querySelectorAll('ol > li')].map((entry) =>
        [...entry.children].map((child) => [child.localName, textOf(child)]),
      ),
    ).toEqual([
      [
        ['h3', 'BSc Tides'],
        ['p', 'Harbour College, 2011 to 2014'],
      ],
      [
        ['h3', 'Buoy handling'],
        ['p', 'Lighthouse Board, 2019'],
      ],
    ]);
    expect(doc.querySelectorAll('ol > li > p.meta')).toHaveLength(2);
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
