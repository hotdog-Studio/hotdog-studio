import { describe, expect, it } from 'vitest';
import ShelfLine from '../../../src/components/ShelfLine.astro';
import { renderHtml } from '../../support/render';

const heading = '<h2 id="tide-heading">Tide Tracker</h2>';
const end = '<a class="shelf-all" href="/tides">All tides</a>';

const render = (props: Record<string, unknown>, slots = { default: heading, end }) =>
  renderHtml(ShelfLine, props, slots);

// An element's children, in order, each by its class, or by its tag where it has none.
const inside = (element: Element | null) =>
  [...(element?.children ?? [])].map(
    (child) => child.getAttribute('class') || child.tagName.toLowerCase(),
  );

describe('ShelfLine', () => {
  it('lays out the tag, the heading it is given, the rule, and what stands at the far end', async () => {
    const doc = await render({ no: 1, of: 3 });
    expect(inside(doc.querySelector('.shelf-line'))).toEqual([
      'shelf-tag',
      'h2',
      'shelf-rule',
      'shelf-all',
    ]);
    expect(doc.querySelector('.shelf-line > h2#tide-heading')?.textContent).toBe('Tide Tracker');
    expect(doc.querySelector('.shelf-line > a.shelf-all')?.getAttribute('href')).toBe('/tides');
  });

  it.each([
    [1, 3, '01 / 03'],
    [9, 10, '09 / 10'],
    [10, 29, '10 / 29'],
  ])('numbers shelf %i of %i as "%s"', async (no, of, text) => {
    const doc = await render({ no, of });
    expect(doc.querySelector('.shelf-tag > .shelf-no')?.textContent).toBe(text);
  });

  it('has a light in the tag before the number, unless it is told to have none', async () => {
    const lit = await render({ no: 2, of: 3 });
    expect(inside(lit.querySelector('.shelf-tag'))).toEqual(['shelf-led', 'shelf-no']);
    const unlit = await render({ no: 2, of: 3, light: false });
    expect(inside(unlit.querySelector('.shelf-tag'))).toEqual(['shelf-no']);
  });

  it('hides the tag, and only the tag, from assistive technology', async () => {
    const doc = await render({ no: 1, of: 3 });
    expect(
      [...doc.querySelectorAll('[aria-hidden]')].map((element) => [
        element.getAttribute('class'),
        element.getAttribute('aria-hidden'),
      ]),
    ).toEqual([['shelf-tag', 'true']]);
  });

  it('ends at the rule where it is given no far end', async () => {
    const doc = await renderHtml(ShelfLine, { no: 1, of: 1 }, { default: heading });
    expect(inside(doc.querySelector('.shelf-line'))).toEqual(['shelf-tag', 'h2', 'shelf-rule']);
  });
});
