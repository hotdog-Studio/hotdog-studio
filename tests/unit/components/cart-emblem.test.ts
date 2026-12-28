import { describe, expect, it } from 'vitest';
import CartEmblem from '../../../src/components/CartEmblem.astro';
import { renderHtml } from '../../support/render';

const render = (props: Record<string, unknown> = {}) => renderHtml(CartEmblem, props);

// The drawing's parts, in order: each element and its class.
const parts = (doc: Document) =>
  [...doc.querySelectorAll('svg > *')].map(
    (part) => `${part.tagName.toLowerCase()}.${part.getAttribute('class')}`,
  );

describe('CartEmblem', () => {
  it.each([
    ['no emblem named', {}],
    ['the chip', { emblem: 'chip' }],
  ])('with %s draws the contacts of a smart card', async (_, props) => {
    const doc = await render(props);
    expect(parts(doc)).toEqual(['rect.emblem-body', 'path.emblem-lines']);
  });

  it('draws a camera for an album of photos: its body, its lens, a dot and a window', async () => {
    const doc = await render({ emblem: 'camera' });
    expect(parts(doc)).toEqual([
      'path.emblem-body',
      'circle.emblem-lines',
      'circle.emblem-dot',
      'path.emblem-lines',
    ]);
    expect(
      [...doc.querySelectorAll('circle')].map((circle) =>
        ['cx', 'cy', 'r'].map((name) => circle.getAttribute(name)).join(' '),
      ),
    ).toEqual(['22 20.5 8', '22 20.5 3.25']);
  });

  it.each(['chip', 'camera'])(
    'draws the %s as one SVG in the same box, hidden from assistive technology',
    async (emblem) => {
      const doc = await render({ emblem });
      const drawings = [...doc.querySelectorAll('svg')];
      expect(
        drawings.map((svg) =>
          ['class', 'viewBox', 'aria-hidden'].map((name) => svg.getAttribute(name)),
        ),
      ).toEqual([['cart-emblem', '0 0 44 34', 'true']]);
      expect(doc.querySelectorAll('[style]')).toHaveLength(0);
    },
  );
});
