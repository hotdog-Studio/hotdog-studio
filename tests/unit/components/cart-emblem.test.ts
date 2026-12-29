import { describe, expect, it } from 'vitest';
import CartEmblem from '../../../src/components/CartEmblem.astro';
import { renderHtml } from '../../support/render';

const render = (emblem: string) => renderHtml(CartEmblem, { emblem });

const SHAPE = ['d', 'x', 'y', 'width', 'height', 'rx', 'cx', 'cy', 'r'];

// The drawing's parts, in order: each element, its class and what gives it its shape.
const parts = (doc: Document) =>
  [...doc.querySelectorAll('svg > *')].map((part) => [
    `${part.tagName.toLowerCase()}.${part.getAttribute('class')}`,
    Object.fromEntries(
      SHAPE.flatMap((name) => {
        const value = part.getAttribute(name);
        return value === null ? [] : [[name, value]];
      }),
    ),
  ]);

// The plate that the window and the code mark are drawn on.
const PLATE = [
  'rect.emblem-body',
  { x: '0.75', y: '0.75', width: '42.5', height: '32.5', rx: '5.5' },
];

const DRAWINGS = {
  // A program: a window with its title bar, a button on it and three lines of text.
  window: [
    PLATE,
    [
      'path.emblem-bar',
      { d: 'M.75 10.75V6.25a5.5 5.5 0 0 1 5.5-5.5h31.5a5.5 5.5 0 0 1 5.5 5.5v4.5Z' },
    ],
    ['rect.emblem-key', { x: '34.25', y: '3.75', width: '4.5', height: '4.5', rx: '1' }],
    ['path.emblem-text', { d: 'M7.5 17h17M7.5 22h24M7.5 27h11' }],
  ],
  code: [
    PLATE,
    ['path.emblem-mark', { d: 'M15 10.25 8.25 17 15 23.75M29 10.25 35.75 17 29 23.75M25 8 19 26' }],
  ],
  camera: [
    [
      'path.emblem-body',
      {
        d: 'M4.75 8.75h7.5l3-5h13.5l3 5h7.5a4 4 0 0 1 4 4v16.5a4 4 0 0 1-4 4H4.75a4 4 0 0 1-4-4V12.75a4 4 0 0 1 4-4Z',
      },
    ],
    ['circle.emblem-lines', { cx: '22', cy: '20.5', r: '8' }],
    ['circle.emblem-dot', { cx: '22', cy: '20.5', r: '3.25' }],
    ['path.emblem-lines', { d: 'M5.75 14h4.5' }],
  ],
};

describe('CartEmblem', () => {
  it.each(Object.entries(DRAWINGS))(
    'draws the %s, and nothing of another',
    async (emblem, drawn) => {
      const doc = await render(emblem);
      expect(parts(doc)).toEqual(drawn);
    },
  );

  it.each(Object.keys(DRAWINGS))(
    'draws the %s as one SVG in the same box, that says which it is, hidden from assistive technology',
    async (emblem) => {
      const doc = await render(emblem);
      const drawings = [...doc.querySelectorAll('svg')];
      expect(
        drawings.map((svg) =>
          ['class', 'viewBox', 'aria-hidden', 'data-emblem'].map((name) => svg.getAttribute(name)),
        ),
      ).toEqual([['cart-emblem', '0 0 44 34', 'true', emblem]]);
      expect(doc.querySelectorAll('[style]')).toHaveLength(0);
    },
  );
});
