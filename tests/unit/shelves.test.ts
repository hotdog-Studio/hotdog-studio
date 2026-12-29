import { describe, expect, it } from 'vitest';
import {
  arrowStep,
  asksToOpen,
  atStop,
  currentShelf,
  fitsRoom,
  hand,
  isEnlarged,
  isWhole,
  keyStep,
  litLight,
  nextStop,
  pager,
  pageStops,
  restThatShows,
  sharesStop,
  shelfStop,
  staysInView,
  stepFrom,
  swipedAs,
  takesWheel,
  tooTall,
  type Layout,
  type Way,
} from '../../src/lib/shelves';

// The home page's stops at 1280 by 800, as the mock-up had them.
const HOME = [0, 453, 836, 1095];
// That page: the header's foot and the lead take 88px, and the introduction stands over the first
// shelf, too tall to share its stop.
const unshared: Layout = {
  over: { top: 88, margin: 0 },
  shelves: [
    { top: 541, margin: 0 },
    { top: 924, margin: 0 },
    { top: 1308, margin: 0 },
  ],
  together: false,
  lead: 88,
  end: 1095,
};
const shared: Layout = {
  ...unshared,
  shelves: [{ top: 300, margin: 0 }, ...unshared.shelves.slice(1)],
  together: true,
};
// A page whose shelves would rest at these places, were it long enough, and what stands over the
// first with it at the top.
const page = (places: readonly number[], end: number): Layout => ({
  over: { top: 88, margin: 0 },
  shelves: places.map((place) => ({ top: 88 + place, margin: 0 })),
  together: true,
  lead: 88,
  end,
});
const none = undefined;

describe('stops', () => {
  it('rests with what stands over the first shelf, each shelf at the lead, and the end', () => {
    expect(pageStops(unshared)).toEqual(HOME);
  });

  it('gives a first shelf that shares the stop over it no stop of its own', () => {
    expect(pageStops(shared)).toEqual([0, 836, 1095]);
    expect([shelfStop(shared, 0), shelfStop(shared, 1)]).toEqual([0, 836]);
    expect(pageStops({ ...shared, together: false })).toEqual([0, 212, 836, 1095]);
  });

  // The third shelf's own place, 1220, is past the end, which is a stop already.
  it('goes no further than the end, and names no place twice', () => {
    expect(shelfStop(unshared, 2)).toBe(1095);
    expect(pageStops({ ...unshared, end: 900 })).toEqual([0, 453, 836, 900]);
    expect(pageStops({ ...unshared, end: 0 })).toEqual([0]);
  });

  it('takes what its scroll margin says off the place it rests at, never above the top', () => {
    const over = (top: number) => ({ ...unshared, over: { top, margin: 60 }, lead: 60 });
    expect(pageStops(over(300))[0]).toBe(180);
    expect(pageStops(over(100))[0]).toBe(0);
  });

  it('needs nothing over the first shelf, and lists places in order', () => {
    const shelves = [
      { top: 500.4, margin: 0 },
      { top: 88, margin: 0 },
    ];
    expect(pageStops({ ...unshared, over: undefined, shelves })).toEqual([0, 412, 1095]);
  });
});

describe('atStop', () => {
  it.each([
    ['on one', 453, true],
    ['a few pixels from one, which is there already', 456.5, true],
    ['between two', 600, false],
    ['a little short of one', 440, false],
  ])('says of a page %s that it is at a stop: %s', (_where, here, there) => {
    expect(atStop(HOME, here)).toBe(there);
  });
});

describe('nextStop', () => {
  it.each<[string, number, Way, number | undefined]>([
    ['between two stops, down', 600, 1, 836],
    ['between two stops, up', 600, -1, 453],
    ['a stop, down', 453, 1, 836],
    ['a stop, up', 453, -1, 0],
    ['the top, down', 0, 1, 453],
    ['the top, up', 0, -1, undefined],
    ['the end, down', 1095, 1, undefined],
    ['the end, up', 1095, -1, 836],
    ['4px short of a stop, down', 449, 1, 836],
    ['5px short of a stop, down', 448, 1, 453],
    ['4px past a stop, up', 457, -1, 0],
    ['5px past a stop, up', 458, -1, 453],
  ])('from %s', (_where, here, way, expected) => {
    expect(nextStop(HOME, here, way)).toBe(expected);
  });
});

describe('stepFrom', () => {
  // Each step is given by where the page is, the shelf it is on and the way.
  type Step = readonly [here: number, current: number, way: Way];
  it.each<[string, Layout, Step, { to: number | undefined; shelf: number | undefined }]>([
    [
      'two at the end: down from the top',
      page([0, 700, 1200], 600),
      [0, 0, 1],
      { to: 600, shelf: 1 },
    ],
    [
      'two at the end: down from the first of them',
      page([0, 700, 1200], 600),
      [600, 1, 1],
      { to: none, shelf: 2 },
    ],
    [
      'two at the end: down from the last',
      page([0, 700, 1200], 600),
      [600, 2, 1],
      { to: none, shelf: none },
    ],
    [
      'two at the end: up from the last',
      page([0, 700, 1200], 600),
      [600, 2, -1],
      { to: 0, shelf: none },
    ],
    [
      'two at the end: up from the first of them',
      page([0, 700, 1200], 600),
      [600, 1, -1],
      { to: 0, shelf: none },
    ],
    [
      'two at the end: up from the top',
      page([0, 700, 1200], 600),
      [0, 0, -1],
      { to: none, shelf: none },
    ],
    [
      'two at the end: down from short of it, on the first of them',
      page([0, 700, 1200], 600),
      [500, 1, 1],
      { to: 600, shelf: 2 },
    ],
    [
      'three at the end: down to it',
      page([0, 400, 800, 1200, 1600], 700),
      [400, 1, 1],
      { to: 700, shelf: 2 },
    ],
    [
      'three at the end: down from the first of them',
      page([0, 400, 800, 1200, 1600], 700),
      [700, 2, 1],
      { to: none, shelf: 3 },
    ],
    [
      'three at the end: down from the second',
      page([0, 400, 800, 1200, 1600], 700),
      [700, 3, 1],
      { to: none, shelf: 4 },
    ],
    [
      'three at the end: down from the last',
      page([0, 400, 800, 1200, 1600], 700),
      [700, 4, 1],
      { to: none, shelf: none },
    ],
    [
      'three at the end: up from the last',
      page([0, 400, 800, 1200, 1600], 700),
      [700, 4, -1],
      { to: 400, shelf: none },
    ],
    ['a stop for each: down', page([0, 400, 800], 800), [0, 0, 1], { to: 400, shelf: 1 }],
    [
      'a stop for each: down to the last',
      page([0, 400, 800], 800),
      [400, 1, 1],
      { to: 800, shelf: 2 },
    ],
    [
      'a stop for each: down from the last',
      page([0, 400, 800], 800),
      [800, 2, 1],
      { to: none, shelf: none },
    ],
    [
      'an end past the last: down to it, where no shelf rests',
      page([0, 400, 800], 900),
      [800, 2, 1],
      { to: 900, shelf: none },
    ],
    ['between two stops: down', page([0, 400, 800], 800), [500, 1, 1], { to: 800, shelf: 2 }],
    [
      'between two stops, on the shelf that rests at the next: down',
      page([0, 400, 800], 800),
      [300, 1, 1],
      { to: 400, shelf: none },
    ],
    [
      'stops 2px apart: down to the first',
      page([0, 598, 1200], 600),
      [0, 0, 1],
      { to: 598, shelf: 1 },
    ],
    [
      'stops 2px apart: down from there',
      page([0, 598, 1200], 600),
      [598, 1, 1],
      { to: none, shelf: 2 },
    ],
    [
      'stops 2px apart: down, the page at the second',
      page([0, 598, 1200], 600),
      [600, 1, 1],
      { to: none, shelf: 2 },
    ],
    [
      'stops 2px apart: up, the page at the second',
      page([0, 598, 1200], 600),
      [600, 2, -1],
      { to: 0, shelf: none },
    ],
    [
      'a page that does not scroll: down',
      page([0, 300, 600], 0),
      [0, 0, 1],
      { to: none, shelf: none },
    ],
  ])('%s', (_what, layout, [here, current, way], expected) => {
    expect(stepFrom(layout, { here, current, fromRest: true }, way)).toEqual(expected);
  });

  // What stands over the first shelf is alone at the top, and the current shelf there is the first,
  // not all of it in view: the next one after that is the second.
  it('leads past a first shelf that rests at the end with others', () => {
    const layout = { ...page([500, 800, 1100], 300), together: false };
    expect(stepFrom(layout, { here: 0, current: 0, fromRest: true }, 1)).toEqual({
      to: 300,
      shelf: 1,
    });
  });

  // Its top and its end are one place, where all of the shelves rest.
  it.each([
    [1, 0, 1],
    [4, 0, 1],
    [4, 2, none],
  ])(
    'on a page that scrolls by %ipx only passes the light on: from %i to %s',
    (end, current, shelf) => {
      const from = { here: 0, current, fromRest: true };
      expect(stepFrom(page([0, 300, 600], end), from, 1)).toEqual({ to: none, shelf });
    },
  );

  // A hand that holds on, or a gesture that waited for the end of a move.
  it.each<[string, Step, { to: number | undefined; shelf: number | undefined }]>([
    ['moves the page, and leads to where that goes', [0, 0, 1], { to: 600, shelf: 1 }],
    ['leads to no other shelf where the page stays', [600, 1, 1], { to: none, shelf: none }],
    ['moves the page back up', [600, 2, -1], { to: 0, shelf: none }],
  ])('for a gesture that did not begin at rest, %s', (_what, [here, current, way], expected) => {
    const from = { here, current, fromRest: false };
    expect(stepFrom(page([0, 700, 1200], 600), from, way)).toEqual(expected);
  });

  // The first shelf has a stop of its own below what stands over it, and is the current one at both.
  it('leads to no shelf where the current one comes to its own stop', () => {
    expect(stepFrom(unshared, { here: 0, current: 0, fromRest: true }, 1)).toEqual({
      to: 453,
      shelf: undefined,
    });
  });
});

describe('arrowStep', () => {
  const press = (key: string, held: Record<string, boolean> = {}) =>
    arrowStep({ key, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, ...held });

  it('goes down the page for the down arrow and back up it for the up arrow', () => {
    expect([press('ArrowDown'), press('ArrowUp')]).toEqual([1, -1]);
  });

  it.each(['ArrowLeft', 'ArrowRight', 'PageDown', 'End', ' ', 'Tab', 'Enter', 'j'])(
    'leaves %s alone',
    (key) => {
      expect(press(key)).toBe(0);
    },
  );

  it.each(['ctrlKey', 'altKey', 'metaKey', 'shiftKey'])(
    'leaves both arrows alone while %s is held',
    (modifier) => {
      const held = { [modifier]: true };
      expect([press('ArrowDown', held), press('ArrowUp', held)]).toEqual([0, 0]);
    },
  );
});

describe('asksToOpen', () => {
  const press = (key: string, held: Record<string, boolean> = {}) =>
    asksToOpen({
      key,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      shiftKey: false,
      repeat: false,
      ...held,
    });

  it('is so of Enter, and of no other key', () => {
    expect(['Enter', ' ', 'ArrowDown', 'o'].map((key) => press(key))).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it.each(['ctrlKey', 'altKey', 'metaKey', 'shiftKey', 'repeat'])(
    'is not so of Enter with %s',
    (held) => {
      expect(press('Enter', { [held]: true })).toBe(false);
    },
  );
});

describe('keyStep', () => {
  // Each step is given by where the page is, the shelf it is on, whether all of that is in view, and
  // the way.
  type Step = readonly [here: number, current: number, whole: boolean, way: Way];
  const each = page([0, 400, 800], 800);
  const pastTheLast = page([0, 400, 800], 900);
  const twoAtTheEnd = page([0, 700, 1200], 600);

  it.each<[string, Layout, Step, { to: number; shelf: number | undefined }]>([
    ['a stop for each: down', each, [0, 0, true, 1], { to: 400, shelf: 1 }],
    ['a stop for each: down to the last', each, [400, 1, true, 1], { to: 800, shelf: 2 }],
    ['a stop for each: up', each, [800, 2, true, -1], { to: 400, shelf: 1 }],
    ['a stop for each: up to the first', each, [400, 1, true, -1], { to: 0, shelf: 0 }],
    ['the first, at the top: up', each, [0, 0, true, -1], { to: 0, shelf: none }],
    ['the last, at the end: down', each, [800, 2, true, 1], { to: 800, shelf: none }],
    ['an end past the last: down to it', pastTheLast, [800, 2, true, 1], { to: 900, shelf: none }],
    [
      'an end past the last, which is still whole there: up',
      pastTheLast,
      [900, 2, true, -1],
      { to: 400, shelf: 1 },
    ],
    [
      'an end past the last, which is not whole there: up',
      pastTheLast,
      [900, 2, false, -1],
      { to: 800, shelf: 2 },
    ],
    ['two at the end: down from the top', twoAtTheEnd, [0, 0, true, 1], { to: 600, shelf: 1 }],
    ['two at the end: down from the first', twoAtTheEnd, [600, 1, true, 1], { to: 600, shelf: 2 }],
    [
      'two at the end: down from the last',
      twoAtTheEnd,
      [600, 2, true, 1],
      { to: 600, shelf: none },
    ],
    ['two at the end: up from the last', twoAtTheEnd, [600, 2, true, -1], { to: 600, shelf: 1 }],
    ['two at the end: up from the first', twoAtTheEnd, [600, 1, true, -1], { to: 0, shelf: 0 }],
    ['between two stops, short of its own: down', each, [300, 1, false, 1], { to: 400, shelf: 1 }],
    ['between two stops, past its own: down', each, [500, 1, false, 1], { to: 800, shelf: 2 }],
    ['between two stops, past its own: up', each, [500, 1, false, -1], { to: 400, shelf: 1 }],
    ['between two stops, short of its own: up', each, [300, 1, false, -1], { to: 0, shelf: 0 }],
    [
      'a hair off its own stop, and so not quite whole: down',
      each,
      [397, 1, false, 1],
      { to: 800, shelf: 2 },
    ],
    [
      'the introduction, with the first shelf further down: down',
      unshared,
      [0, 0, false, 1],
      { to: 453, shelf: 0 },
    ],
    [
      'the first shelf, with the introduction further up: up',
      unshared,
      [453, 0, true, -1],
      { to: 0, shelf: none },
    ],
    [
      'a page that does not scroll: down',
      page([0, 300, 600], 0),
      [0, 0, true, 1],
      { to: 0, shelf: 1 },
    ],
    [
      'a page that does not scroll: up',
      page([0, 300, 600], 0),
      [0, 2, true, -1],
      { to: 0, shelf: 1 },
    ],
  ])('%s', (_what, layout, [here, current, whole, way], expected) => {
    expect(keyStep(layout, { here, current, whole }, way)).toEqual(expected);
  });

  it('goes to the first shelf at the top, where nothing stands over it', () => {
    const bare = { ...unshared, over: undefined };
    expect(keyStep(bare, { here: 453, current: 0, whole: true }, -1)).toEqual({
      to: 453,
      shelf: none,
    });
  });
});

describe('the shelf the page is on', () => {
  // Between the lead and the bar of a window 800px tall.
  const view = { top: 88, bottom: 752 };
  const span = (top: number, bottom: number) => ({ top, bottom });
  // Somewhere short of the page's end, which is 1095px down.
  const midway = { here: 453, end: 1095 };

  it.each([
    ['the one that is wholly in view', [span(-260, 60), span(88, 420), span(448, 900)], 1, true],
    ['the upper of two that are', [span(88, 380), span(408, 700)], 0, true],
    // Of itself: 0.52 of the first and 0.75 of the second.
    ['failing that, the most in view', [span(-112, 288), span(308, 900)], 1, false],
    ['by its own share, not by pixels', [span(-400, 280), span(700, 800)], 1, false],
    ['the upper of two that are as much', [span(-120, 280), span(553, 953)], 0, false],
    ['the first, with all of them below', [span(900, 1200), span(1228, 1500)], 0, false],
    ['the last, with all of them above', [span(-900, -500), span(-472, -100)], 1, false],
  ])('is %s', (_which, shelves, index, whole) => {
    expect(currentShelf(shelves, view, midway)).toEqual({ index, whole });
  });

  // A tall window shows the last two whole at the end of the page.
  const twoWhole = [span(-377, 106), span(134, 617), span(645, 1128)];
  const tall = { top: 88, bottom: 1252 };

  it.each([
    ['at the end, the last of those wholly in view', 946, 2],
    ['a few pixels short of the end, which is the end still', 942, 2],
    ['further short of it, the topmost of them', 941, 1],
  ])('is %s', (_which, here, index) => {
    expect(currentShelf(twoWhole, tall, { here, end: 946 })).toEqual({ index, whole: true });
  });

  it('takes a page that does not scroll to be at no end: the topmost whole shelf', () => {
    const both = [span(100, 400), span(428, 700)];
    expect(currentShelf(both, view, { here: 0, end: 0 })).toEqual({ index: 0, whole: true });
  });

  it.each([
    ['in place of the topmost', 453, 2],
    ['in place of the last at the end', 946, 1],
  ])('is the one led to where it is wholly in view, %s', (_which, here, led) => {
    expect(currentShelf(twoWhole, tall, { here, end: 946 }, led)).toEqual({
      index: led,
      whole: true,
    });
  });

  it('is not the one led to where that is not wholly in view', () => {
    expect(currentShelf(twoWhole, tall, { here: 453, end: 946 }, 0)).toEqual({
      index: 1,
      whole: true,
    });
  });

  it('is the most in view at the end too, with none wholly in view', () => {
    const shelves = [span(-112, 288), span(308, 900)];
    expect(currentShelf(shelves, view, { here: 1095, end: 1095 })).toEqual({
      index: 1,
      whole: false,
    });
  });

  it.each([
    ['at the lead', span(88, 400), true],
    ['a few pixels above it, clear of the header yet', span(80, 400), true],
    ['further above it', span(70, 400), false],
    ['with its foot on the bar', span(420, 753), true],
    ['with its foot under the bar', span(420, 756), false],
  ])('counts a shelf %s as whole or not', (_where, shelf, whole) => {
    expect(isWhole(shelf, view)).toBe(whole);
  });
});

describe('fitsRoom', () => {
  it.each([
    ['all of them fit', [400, 664, 356], true],
    ['one is a pixel too tall', [400, 665, 356], false],
    ['there is nothing', [], false],
  ])('is paged or not when %s', (_when, heights, paged) => {
    expect(fitsRoom(heights, 664)).toBe(paged);
  });

  // What stands over the first shelf rests with the whole header in view: on a phone the header is
  // then taller than its stuck part by its scroll margin, which is that much less room.
  it.each([
    ['fits under the whole header', 604, true],
    ['is a pixel too tall under it', 605, false],
  ])('counts what stands over the first shelf with its margin: it %s', (_how, height, paged) => {
    expect(fitsRoom([356], 664, { height, margin: 60 })).toBe(paged);
  });
});

describe('staysInView', () => {
  // The page's end is 1095px down, and the header's foot and the lead take 88px.
  it.each([
    ['ends under the lead there', 1184, true],
    ['ends at the lead', 1183, false],
    ['has gone before then', 900, false],
    ['is below the end altogether', 2000, true],
  ])('says whether a shelf that %s is still in view at the end', (_how, bottom, stays) => {
    expect(staysInView(bottom, 1095, 88)).toBe(stays);
  });
});

describe('sharesStop', () => {
  it.each([
    ['both fit in the room', 0, 752, true],
    ['the two are a pixel too tall', 0, 753, false],
    ['both fit under a header that is all in view', 60, 692, true],
    ['the header that is all in view leaves a pixel too little', 60, 693, false],
  ])('when %s', (_when, margin, bottom, together) => {
    expect(sharesStop({ top: 88, margin }, bottom, 664)).toBe(together);
  });
});

describe('litLight', () => {
  // Three lights, for the shelves 0, 1 and 4: the second stands for shelves 1 to 3.
  it.each([
    [0, 0],
    [1, 1],
    [3, 1],
    [4, 2],
    [9, 2],
  ])('on shelf %i lights light %i', (current, light) => {
    expect(litLight([0, 1, 4], current)).toBe(light);
  });

  it('lights none where there is no rail', () => {
    expect(litLight([], 0)).toBe(-1);
  });

  // A light whose id names no shelf has -1 for one.
  it.each([
    ['alone', [-1], -1],
    ['after one that has a shelf', [0, -1], 0],
    ['between two that have', [0, -1, 4], 0],
  ])('never lights a light that has no shelf, %s', (_where, lights, light) => {
    expect(litLight(lights, 2)).toBe(light);
  });
});

describe('takesWheel', () => {
  const notch = { deltaX: 0, deltaY: 100, ctrlKey: false, shiftKey: false };

  it.each([
    ['down', {}, true],
    ['up', { deltaY: -100 }, true],
    ['more down than sideways', { deltaX: 99 }, true],
    ['as far sideways as down', { deltaX: -100 }, false],
    ['sideways', { deltaX: 50, deltaY: 10 }, false],
    ['with Control held, which zooms', { ctrlKey: true }, false],
    ['with Shift held, which goes sideways', { shiftKey: true }, false],
  ])('on a paged page, of an event %s', (_what, change, taken) => {
    expect(takesWheel({ ...notch, ...change }, true)).toBe(taken);
  });

  it('takes nothing on a page that is not paged', () => {
    expect(takesWheel(notch, false)).toBe(false);
  });

  // The page would carry the cartridge away from the slot, so the notch is taken, to be dropped.
  it.each([true, false])('takes a notch while a cartridge is on its way, paged: %s', (paged) => {
    expect(takesWheel(notch, paged, true)).toBe(true);
  });

  it.each([
    ['with Control held', { ctrlKey: true }],
    ['with Shift held', { shiftKey: true }],
    ['sideways', { deltaX: 50, deltaY: 10 }],
  ])('leaves an event %s alone, also then', (_what, change) => {
    expect(takesWheel({ ...notch, ...change }, true, true)).toBe(false);
  });
});

describe('isEnlarged', () => {
  // A browser may give the scale of a page at its own size with an error of rounding in it.
  it.each([
    ['at its own size', 1, false],
    ['at its own size, but for a rounding', 1.0000001, false],
    ['enlarged a little', 1.1, true],
    ['enlarged to twice its size', 2, true],
    ['in a browser that does not say', undefined, false],
  ])('of a page %s', (_how, scale, enlarged) => {
    expect(isEnlarged(scale)).toBe(enlarged);
  });
});

// A run of wheel events: when each was made (ms), and its deltaY (px).
type Run = readonly (readonly [time: number, delta: number])[];
const every = (ms: number, sizes: readonly number[], from = 0): Run =>
  sizes.map((size, at) => [from + at * ms, size]);
const times = (count: number, size: number): number[] => Array<number>(count).fill(size);
// A trackpad's swipe: up to its peak, and then what it sends after the fingers have left, which only
// falls.
function swipe(peak: number, fall = 0.965): number[] {
  const sizes = [4, 14, 33, 58, 82].filter((size) => size < peak);
  for (let size = peak; size >= 1; size *= fall) sizes.push(size);
  return sizes;
}
const upwards = (sizes: readonly number[]) => sizes.map((size) => -size);

describe('hand', () => {
  const read = (run: Run) => {
    const feel = hand();
    return run.map(([time, delta]) => feel(time, delta));
  };
  const starts = (run: Run) => read(run).map((one) => one.starts);
  const holds = (run: Run) => read(run).map((one) => one.holds);
  const [no, yes] = [false, true];

  it('starts a gesture with its first event of 4px', () => {
    expect(starts(every(12, [3, 3, 4, 5]))).toEqual([no, no, yes, no]);
  });

  it.each([
    [159, no],
    [160, yes],
  ])('after %ims without an event, starts another: %s', (quiet, again) => {
    expect(
      starts([
        [0, 50],
        [quiet, 50],
      ]),
    ).toEqual([yes, again]);
  });

  it.each([
    [-3, no],
    [-4, yes],
  ])('at an event of %ipx the other way, starts another: %s', (delta, again) => {
    expect(starts(every(12, [50, delta]))).toEqual([yes, again]);
  });

  it.each([
    ['fallen to 0.6 of the peak, and 1.5 times that', [50, 30, 45], yes],
    ['not fallen as far as 0.6 of the peak', [50, 31, 47], no],
    ['short of 1.5 times the smallest', [50, 30, 44], no],
    ['1.5 times it, but under 12px', [20, 7, 11], no],
    ['1.5 times it, and 12px', [20, 7, 12], yes],
  ])('when the sizes rise again, %s', (_how, sizes, again) => {
    expect(starts(every(12, sizes))).toEqual([yes, no, again]);
  });

  it.each([
    ['as big as a tenth of a second before', [100, 100, 100], yes],
    ['0.95 of it', [100, 100, 95], yes],
    ['under 0.95 of it', [100, 100, 94], no],
    ['12px', [12, 12, 12], yes],
    ['under 12px', [11, 11, 11], no],
  ])('holds on with an event %s', (_how, sizes, held) => {
    expect(holds(every(50, sizes))).toEqual([no, no, held]);
  });
});

describe('pager', () => {
  const MOVE_MS = 500;

  // The stops a run of events makes on the home page, from its top, where every move lasts 500ms.
  function play(run: Run): number[] {
    const pages = pager();
    const made: number[] = [];
    let here = 0;
    let ends = Infinity; // when the move under way is over
    const move = (way: Way | 0, time: number) => {
      const to = way === 0 ? undefined : nextStop(HOME, here, way);
      if (to === undefined || !pages.go(to, here)) return;
      here = to;
      made.push(to);
      ends = time + MOVE_MS;
    };
    const restUntil = (time: number) => {
      while (ends !== Infinity && ends <= time) {
        const at = ends;
        ends = Infinity;
        move(pages.ended(true), at);
      }
    };
    for (const [time, delta] of run) {
      restUntil(time);
      move(pages.wheel(time, delta), time);
    }
    restUntil(Number.MAX_VALUE);
    return made;
  }

  const down = every(12, swipe(95));

  it.each<[string, Run, number[]]>([
    ['a swipe', down, [453]],
    ['a hard swipe', every(12, swipe(240, 0.95)), [453]],
    ['a gentle swipe', every(16, swipe(22)), [453]],
    ['a swipe that begins with a hand barely moving', every(12, [1, 1, 2, 3, ...swipe(95)]), [453]],
    [
      'two swipes, the second into the tail of the first',
      [...down.filter(([time]) => time < 720), ...every(12, swipe(95), 720)],
      [453, 836],
    ],
    [
      'a swipe down and at once one up',
      [...down.slice(0, 20), ...every(12, upwards(swipe(95)), 240)],
      [453, 0],
    ],
    [
      'a swipe up as soon as one down has run out',
      every(12, [...swipe(95), ...upwards(swipe(95))]),
      [453, 0],
    ],
    ['200 events of 18', every(12, times(200, 18)), [453, 836, 1095]],
    ['a notch, and another 300ms later', every(300, times(2, 100)), [453, 836]],
    ['50 notches', every(60, times(50, 100)), [453, 836, 1095]],
    ['six notches within 125ms', every(25, times(6, 100)), [453]],
    ['60 events of 2', every(12, times(60, 2)), []],
    ['three notches within one move: only one waits', every(170, times(3, 100)), [453, 836]],
    [
      'a notch up after one down that is waiting: the last one asked for',
      every(170, [100, 100, -100]),
      [453, 0],
    ],
  ])('makes of %s its stops', (_what, run, made) => {
    expect(play(run)).toEqual(made);
  });
});

describe('whether a gesture began with the page at rest', () => {
  const spin = every(12, times(20, 18));
  const turn = (pages: ReturnType<typeof pager>, run: Run) =>
    run.map(([time, delta]) => pages.wheel(time, delta)).at(-1);

  it('is so of its first event, and not of a hand that holds on', () => {
    const pages = pager();
    expect([turn(pages, spin.slice(0, 1)), pages.fromRest()]).toEqual([1, true]);
    expect([turn(pages, spin.slice(1)), pages.fromRest()]).toEqual([1, false]);
    expect([turn(pages, [[1000, 100]]), pages.fromRest()]).toEqual([1, true]);
  });

  // A busy page is told of two notches of a wheel in one event, and a size that rises again begins a
  // gesture. The wheel has not paused, though.
  it('is not so of a wheel turned evenly whose events tell of one notch and of two', () => {
    const pages = pager();
    const uneven = every(
      70,
      times(12, 120).map((size, at) => size * (1 + (at % 2))),
    );
    expect([turn(pages, uneven.slice(0, 1)), pages.fromRest()]).toEqual([1, true]);
    const ways = uneven
      .slice(1)
      .map(([time, delta]) => [pages.wheel(time, delta), pages.fromRest()]);
    // The page may still be moved on by it.
    expect(ways.map(([way]) => way)).toContain(1);
    expect(ways.map(([, fromRest]) => fromRest)).not.toContain(true);
    expect([turn(pages, [[770 + 160, 120]]), pages.fromRest()]).toEqual([1, true]);
  });

  it('is so of one that begins, after a pause, with a hand barely moving', () => {
    const pages = pager();
    turn(pages, spin);
    // The last is of a size to begin with, after two that are not: it rises again, too.
    expect([
      turn(pages, [
        [1000, 2],
        [1012, 1],
        [1024, 14],
      ]),
      pages.fromRest(),
    ]).toEqual([1, true]);
  });

  it('is not so of one that waited for the end of a move, but is of the next', () => {
    const pages = pager();
    turn(pages, [[0, 100]]);
    pages.go(836, 453);
    expect(turn(pages, [[300, 100]])).toBe(0);
    expect([pages.ended(true), pages.fromRest()]).toEqual([1, false]);
    expect([turn(pages, [[1000, 100]]), pages.fromRest()]).toEqual([1, true]);
  });
});

describe('when a move is over', () => {
  const STOPS = Array.from({ length: 12 }, (_, at) => at * 400);
  type Page = {
    /** How long the page takes to scroll from stop to stop, and from one frame to the next. */
    lasts?: number;
    frame?: number;
    /** Whether the browser says when a scroll has ended. */
    saysEnd?: boolean;
    /** When the visitor presses Home. */
    home?: number;
  };

  // When each move began, for notches down the page at these times.
  function begun(
    notches: readonly number[],
    { lasts = 300, frame = 20, saysEnd = true, home }: Page = {},
  ): number[] {
    const pages = pager();
    const began: number[] = [];
    let now = 0;
    let here = 0;
    let scroll: { from: number; to: number; at: number } | undefined;
    // As the script does it: a timer, and where the pager asks for one a frame after that, both given
    // up for the next word of the move.
    let due: { at: number; drawn: boolean } | undefined;
    const hear = (what: Parameters<typeof pages.overIn>[0]) => {
      const over = pages.overIn(what, here);
      if (over) due = { at: now + over.ms, drawn: over.drawn };
    };
    const step = (way: Way | 0) => {
      const to = way === 0 ? undefined : nextStop(STOPS, here, way);
      if (to === undefined || !pages.go(to, here)) return;
      began.push(now);
      scroll = { from: here, to, at: now };
      hear('asked');
    };
    const draw = () => {
      if (!scroll || now === scroll.at || now % frame !== 0) return;
      const { from, to, at } = scroll;
      const share = Math.min(1, (now - at) / lasts);
      here = from + (to - from) * share;
      if (share === 1) scroll = undefined;
      hear('scroll');
      if (share === 1 && saysEnd) hear('scrollend');
    };
    for (; now < 10_000; now += 1) {
      if (now === home) scroll = { from: here, to: 0, at: now };
      if (notches.includes(now)) step(pages.wheel(now, 100));
      draw();
      // What a frame has scrolled is said before its callbacks are called.
      if (due && now >= due.at && (!due.drawn || (now > due.at && now % frame === 0))) {
        due = undefined;
        step(pages.ended(true));
      }
    }
    return began;
  }

  const EITHER = [
    ['says when a scroll has ended', true],
    ['does not', false],
  ] as const;

  it.each(EITHER)(
    'loses none of seven notches half a second apart in a browser that %s',
    (_, saysEnd) => {
      const notches = [0, 500, 1000, 1500, 2000, 2500, 3000];
      expect(begun(notches, { saysEnd })).toEqual(notches);
    },
  );

  // The page ends its scroll at the top, which is not where the move was bound.
  it.each(EITHER)(
    'has the wheel back once the page is still after Home, in a browser that %s',
    (_, saysEnd) => {
      expect(begun([0, 600], { home: 100, saysEnd })).toEqual([0, 600]);
    },
  );

  it.each([
    ['says when a scroll has ended', true, 660],
    ['does not', false, 800],
  ])('takes no move for over between two slow frames, in a browser that %s', (_, saysEnd, next) => {
    expect(begun([0, 250], { lasts: 600, frame: 100, saysEnd })).toEqual([0, next]);
  });

  // Further apart than the page has to be still for: the move ends at the first frame that has not
  // scrolled, and not at the timer.
  it.each([
    [200, true, 1260],
    [400, true, 1260],
    [200, false, 1400],
    [400, false, 1600],
  ])('nor between frames %ims apart, the end being said: %s', (frame, saysEnd, next) => {
    expect(begun([0, 250], { lasts: 1200, frame, saysEnd })).toEqual([0, next]);
  });

  it('takes no move for over while the page still scrolls, however long that takes', () => {
    expect(begun([0, 1900], { lasts: 2000 })).toEqual([0, 2060]);
  });

  // The page at 453 has been asked for 836.
  it.each([
    ['1400ms after it was asked for, should the page never scroll', 'asked', 453, 1400, false],
    ['60ms after it was asked for, where the page is already', 'asked', 836, 60, false],
    ['150ms after the page last scrolled, and a frame', 'scroll', 612, 150, true],
    ['60ms after the scroll there has ended', 'scrollend', 836, 60, false],
  ] as const)('is %s', (_when, what, here, ms, drawn) => {
    const pages = pager();
    pages.go(836, 453);
    expect(pages.overIn(what, here)).toEqual({ ms, drawn });
  });

  it('is nothing to wait for with no move under way', () => {
    const pages = pager();
    expect([pages.overIn('scroll', 612), pages.overIn('scrollend', 612)]).toEqual([
      undefined,
      undefined,
    ]);
  });
});

describe('a move under way', () => {
  // Between the lead and the bar of a window 800px tall, and two shelves as they are at 460.
  const view = { top: 88, bottom: 752 };
  const first = { top: 88, bottom: 444 };
  const second = { top: 464, bottom: 820 };
  // A notch down from the first shelf's stop, on its way to the second's.
  const underWay = () => {
    const pages = pager();
    expect(pages.wheel(0, 100)).toBe(1);
    expect(pages.go(836, 453)).toBe(true);
    return pages;
  };
  // The same, with a second notch waiting for it to end.
  const withOneWaiting = () => {
    const pages = underWay();
    expect(pages.wheel(170, 100)).toBe(0);
    return pages;
  };

  it('makes the waiting gesture wait no longer than its end', () => {
    const pages = withOneWaiting();
    expect(pages.ended(true)).toBe(1);
    expect(pages.ended(true)).toBe(0);
  });

  it.each([
    ['another place, as a light of the rail or the focus does', 1095],
    ['the place it is heading for', 836],
    ['the place it is just leaving', 453],
  ])('drops the waiting gesture when the page is asked for %s', (_which, to) => {
    const pages = withOneWaiting();
    pages.go(to, 460);
    expect(pages.ended(true)).toBe(0);
  });

  it('drops the waiting gesture when told to, and goes on', () => {
    const pages = withOneWaiting();
    pages.drop();
    expect(pages.sees(second, view, 460)).toBe(true);
    expect(pages.ended(true)).toBe(0);
  });

  it('makes no further move on a page that is no longer paged', () => {
    const pages = withOneWaiting();
    expect(pages.ended(false)).toBe(0);
    expect(pages.ended(true)).toBe(0);
    // The wheel is not held back either.
    expect(pages.wheel(340, 100)).toBe(1);
  });

  it('leaves nothing behind when it is forgotten', () => {
    const pages = withOneWaiting();
    pages.reset();
    expect(pages.sees(first, view, 460)).toBe(true);
    expect(pages.ended(true)).toBe(0);
    // Nor is the wheel held back, or the gesture it was in the middle of.
    expect(pages.wheel(180, 100)).toBe(1);
  });

  // The browser's own scrolling may have taken the page elsewhere since, so where it was bound is
  // not taken to be where it is going.
  it.each([
    ['the place it is heading for', 836],
    ['the place the page is passing', 460],
    ['another', 1095],
  ])('asks for a scroll to %s', (_which, to) => {
    expect(underWay().go(to, 460)).toBe(true);
  });

  it('says where it is bound, while it is under way', () => {
    const pages = pager();
    expect(pages.bound()).toBeUndefined();
    pages.go(836, 453);
    expect(pages.bound()).toBe(836);
    pages.ended(true);
    expect(pages.bound()).toBeUndefined();
  });

  it('goes on after the focus has stopped it, but not once a key has scrolled the page elsewhere', () => {
    const pages = pager();
    expect(pages.goesOn()).toBeUndefined();
    pages.go(836, 453);
    // The keys that move the focus, and one that does nothing.
    for (const key of ['Shift', 'Tab', 'a', undefined]) pages.drop(key);
    expect(pages.goesOn()).toBe(836);
    pages.drop('Home');
    expect(pages.goesOn()).toBeUndefined();
    pages.drop('Tab');
    expect(pages.goesOn()).toBeUndefined();
    // The next move is another.
    pages.go(1095, 0);
    expect(pages.goesOn()).toBe(1095);
    pages.ended(true);
    expect(pages.goesOn()).toBeUndefined();
  });

  // Chrome drops a smooth scroll to where one was bound that the browser has just stopped, as it does
  // when something takes the focus, until it has drawn the frame of that stop.
  it('has the page follow the focus a frame later while it is under way', () => {
    const pages = pager();
    expect(pages.followsIn()).toBe(1);
    pages.go(836, 453);
    expect(pages.followsIn()).toBe(2);
    pages.ended(true);
    expect(pages.followsIn()).toBe(1);
  });

  // A scroll that another replaced is said to have ended too, with the page still on its way.
  it.each([
    ['where it was bound', 836, true],
    ['a pixel short of there, as a zoomed page rests', 835.2, true],
    // The end of a page is its height less the window's, two rounded numbers: on a screen scaled to
    // 125% the page can rest that far from it.
    ['a pixel and a half short of there', 834.5, true],
    ['three pixels short of there', 833, false],
    ['on its way there', 612, false],
    ['somewhere else', 0, false],
  ])('is ended by the end of a scroll %s: %s', (_where, here, ends) => {
    expect(underWay().overIn('scrollend', here) !== undefined).toBe(ends);
  });

  it('asks for no scroll to where a resting page is', () => {
    expect(pager().go(453, 453.4)).toBe(false);
    expect(pager().go(453, 455)).toBe(true);
  });

  it('judges what is in view by where the page will be', () => {
    const pages = underWay();
    expect([pages.sees(first, view, 460), pages.sees(second, view, 460)]).toEqual([false, true]);
  });

  it('judges it by where the page is, once it rests', () => {
    const pages = underWay();
    pages.ended(true);
    expect([pages.sees(first, view, 460), pages.sees(second, view, 460)]).toEqual([true, false]);
  });
});

// WebKit drops a scroll that is asked for before it has done with the jump to a page's address.
describe('where a key finds the page', () => {
  // Three shelves 600px tall with a stop each, at 0, 700 and 1400, in a window with room for one.
  const view = { top: 88, bottom: 752 };
  const at = (here: number) =>
    [88, 788, 1488].map((top) => ({ top: top - here, bottom: top + 600 - here }));
  const found = (pages: ReturnType<typeof pager>, here: number, end = 1400) =>
    pages.finds(at(here), view, { here, end });

  it('is where it rests, on the shelf in view there', () => {
    expect(found(pager(), 700)).toEqual({ here: 700, current: 1, whole: true });
    expect(found(pager(), 800)).toEqual({ here: 800, current: 1, whole: false });
  });

  it('is on the shelf that the page was led to, where it rests', () => {
    const pages = pager();
    // A window that shows all three, so that the first would be the current one.
    const tall = { top: 88, bottom: 2400 };
    pages.lead(1, 0);
    expect(pages.finds(at(0), tall, { here: 0, end: 0 })).toEqual({
      here: 0,
      current: 1,
      whole: true,
    });
  });

  // So that quick presses add up.
  it('is where the move under way is bound, on the shelf that leads to', () => {
    const pages = pager();
    pages.go(700, 0);
    pages.lead(1, 0);
    expect(found(pages, 40)).toEqual({ here: 700, current: 1, whole: true });
    pages.go(1400, 40);
    pages.lead(2, 40);
    expect(found(pages, 90)).toEqual({ here: 1400, current: 2, whole: true });
  });

  it('is where the move under way is bound, on the shelf in view there, where that leads to none', () => {
    const pages = pager();
    pages.go(700, 1400);
    expect(found(pages, 1300)).toEqual({ here: 700, current: 1, whole: true });
  });

  it('is where it is, once a key has scrolled the page elsewhere since the move began', () => {
    const pages = pager();
    pages.go(700, 0);
    pages.lead(1, 0);
    pages.drop('End');
    expect(found(pages, 1390)).toEqual({ here: 1390, current: 2, whole: true });
  });

  it('is no news of the move: the shelf it leads to is not named before the page is there', () => {
    const pages = pager();
    pages.go(700, 0);
    pages.lead(1, 0);
    found(pages, 40);
    expect(pages.leads(40)).toBeUndefined();
    expect(pages.leads(700)).toBe(1);
  });
});

describe('what has the focus, when a key is pressed', () => {
  const view = { top: 88, bottom: 752 };
  const shows = (top: number, bottom: number) => pager().shows({ top, bottom }, view, 0);

  it('is in view where any of it is, between the lead and the bar', () => {
    expect(shows(100, 140)).toBe(true);
    expect(shows(0, 100)).toBe(true);
    expect(shows(740, 1000)).toBe(true);
    expect(shows(0, 1000)).toBe(true);
  });

  it('is not above the lead or under the bar, nor by the few pixels that a page rests off its stop', () => {
    expect(shows(-200, 60)).toBe(false);
    expect(shows(-200, 92)).toBe(false);
    expect(shows(748, 900)).toBe(false);
    expect(shows(800, 900)).toBe(false);
  });

  it('is judged where the move under way is bound', () => {
    const pages = pager();
    pages.go(700, 0);
    // Whole in view now, and gone once the page is there; and the other way round.
    expect(pages.shows({ top: 100, bottom: 400 }, view, 0)).toBe(false);
    expect(pages.shows({ top: 800, bottom: 1100 }, view, 0)).toBe(true);
  });

  it('is judged where it is, once a key has scrolled the page elsewhere since the move began', () => {
    const pages = pager();
    pages.go(700, 0);
    pages.drop('End');
    expect(pages.shows({ top: 100, bottom: 400 }, view, 0)).toBe(true);
    expect(pages.shows({ top: 800, bottom: 1100 }, view, 0)).toBe(false);
  });
});

describe('a move that the page never made', () => {
  const lost = () => {
    const pages = pager();
    pages.go(836, 453);
    pages.lead(1, 453);
    return pages;
  };

  it('is asked for once more, and only once', () => {
    const pages = lost();
    expect(pages.again(453, true)).toBe(836);
    expect(pages.bound()).toBe(836);
    expect(pages.again(453, true)).toBeUndefined();
  });

  it('may be asked for once more each time there is a new one', () => {
    const pages = lost();
    pages.again(453, true);
    pages.ended(true);
    pages.go(1095, 453);
    expect(pages.again(453, true)).toBe(1095);
  });

  it('keeps what it led to, and the gesture that waits for its end', () => {
    const pages = lost();
    pages.wheel(0, 100);
    pages.again(453, true);
    expect(pages.leads(453)).toBeUndefined();
    expect(pages.leads(836)).toBe(1);
    expect(pages.ended(true)).toBe(1);
  });

  it.each<[string, (pages: ReturnType<typeof pager>) => unknown, number, boolean]>([
    ['a scroll has been heard since', (pages) => pages.overIn('scroll', 453), 453, true],
    ['the end of one has, wherever it was', (pages) => pages.overIn('scrollend', 453), 453, true],
    ['the page is there all the same', () => undefined, 834.5, true],
    ['a key has scrolled the page elsewhere', (pages) => pages.drop('Home'), 453, true],
    ['the page no longer snaps to stops', () => undefined, 453, false],
    ['it is over', (pages) => pages.ended(true), 453, true],
    ['the page has been left', (pages) => pages.reset(), 453, true],
    ['the browser has jumped to a shelf', (pages) => pages.jumped(2, 1095), 453, true],
  ])('is not asked for again where %s', (_when, happen, here, snaps) => {
    const pages = lost();
    happen(pages);
    expect(pages.again(here, snaps)).toBeUndefined();
  });

  it('is asked for again after a key that scrolls nothing', () => {
    const pages = lost();
    pages.drop('Tab');
    expect(pages.again(453, true)).toBe(836);
  });
});

describe('a shelf led to by a light or the focus', () => {
  // The third shelf, led to from the second's stop: a move to the end of the page.
  const led = () => {
    const pages = pager();
    expect(pages.go(1095, 836)).toBe(true);
    pages.lead(2, 836);
    return pages;
  };

  it('is named once the page is where that took it', () => {
    const pages = led();
    expect(pages.leads(900)).toBeUndefined();
    expect(pages.leads(1093)).toBe(2);
    pages.ended(true);
    expect(pages.leads(1095)).toBe(2);
  });

  it('is forgotten once the page has left there', () => {
    const pages = led();
    expect(pages.leads(1095)).toBe(2);
    expect(pages.leads(1000)).toBeUndefined();
    expect(pages.leads(1095)).toBeUndefined();
  });

  it('is forgotten where the move ends elsewhere', () => {
    const pages = led();
    pages.ended(true);
    expect(pages.leads(900)).toBeUndefined();
    expect(pages.leads(1095)).toBeUndefined();
  });

  it('is named with no move, where the page was there already', () => {
    const pages = pager();
    expect(pages.go(1095, 1095)).toBe(false);
    pages.lead(1, 1095);
    expect(pages.leads(1095)).toBe(1);
  });

  it('is forgotten with another move', () => {
    const pages = led();
    expect(pages.leads(1095)).toBe(2);
    pages.go(453, 1095);
    expect(pages.leads(1095)).toBeUndefined();
  });

  // The focus may ask for that, when it goes to a link in the header during the move.
  it('is kept where the page is asked for the place it is on its way to', () => {
    const pages = led();
    pages.go(1095, 900);
    expect(pages.leads(1095)).toBe(2);
  });

  // A page back from the browser's cache is where it was left.
  it('is kept through the page being left, and named where the page is back there', () => {
    const pages = led();
    expect(pages.leads(1095)).toBe(2);
    pages.reset();
    expect(pages.leads(1095)).toBe(2);
    pages.reset();
    expect(pages.leads(0)).toBeUndefined();
    expect(pages.leads(1095)).toBeUndefined();
  });

  // What the opening address names gives way to what the visitor has done while the page loaded.
  it.each<[string, (pages: ReturnType<typeof pager>) => unknown, boolean]>([
    ['nothing has happened', () => undefined, true],
    ['a move is under way', (pages) => pages.go(453, 0), false],
    ['a light or the focus has led somewhere', (pages) => pages.lead(1, 453), false],
    ['a move is over that led nowhere', (pages) => [pages.go(453, 0), pages.ended(true)], true],
  ])('says whether the visitor has moved on: %s', (_when, happen, idle) => {
    const pages = pager();
    happen(pages);
    expect(pages.idle()).toBe(idle);
  });

  // A link within the page, followed on the page: the browser jumps, and that ends a move.
  it('is the one the page has jumped to by itself, and no move is under way after that', () => {
    const pages = pager();
    pages.go(453, 0);
    pages.jumped(1, 1095);
    expect(pages.bound()).toBeUndefined();
    expect(pages.leads(1095)).toBe(1);
    expect(pages.ended(true)).toBe(0);
  });

  it('is kept through a key or a press that moves nothing', () => {
    const pages = led();
    pages.drop();
    expect(pages.leads(1095)).toBe(2);
  });
});

describe('the focus a window gives back', () => {
  const link = { name: 'a link' };
  const other = { name: 'another' };

  it('is told from a move of it, once', () => {
    const pages = pager();
    pages.away(link);
    expect([pages.back(link), pages.back(link)]).toEqual([true, false]);
  });

  it('is not what had the focus, where something else takes it first', () => {
    const pages = pager();
    pages.away(link);
    expect([pages.back(other), pages.back(link)]).toEqual([false, false]);
  });

  it.each<[string, (pages: ReturnType<typeof pager>) => void]>([
    ['a key or a press', (pages) => pages.drop()],
    ['the page being left', (pages) => pages.reset()],
  ])('is waited for no longer after %s', (_what, happen) => {
    const pages = pager();
    pages.away(link);
    happen(pages);
    expect(pages.back(link)).toBe(false);
  });

  // Browsers give the focus back to what had it on a page they bring back from their cache, too.
  it('is waited for where the page is left with something focused', () => {
    const pages = pager();
    pages.reset(link);
    expect([pages.back(link), pages.back(link)]).toEqual([true, false]);
  });

  it('is nothing where nothing had the focus', () => {
    const pages = pager();
    expect(pages.back(null)).toBe(false);
    pages.away(null);
    expect(pages.back(null)).toBe(false);
  });
});

describe('swipedAs', () => {
  const phone = { finger: true, enlarged: false };
  const rows = (count: number): number[] => Array.from({ length: count }, () => 500);

  it.each([
    ['one shelf', 1, 'each'],
    ['the longest list that a finger goes through row by row', 8, 'each'],
    ['one more than that', 9, 'free'],
    ['a list of albums', 29, 'free'],
    ['nothing', 0, undefined],
  ])('is how a finger moves a page of %s', (_what, count, swiped) => {
    expect(swipedAs(rows(count), 555, phone)).toBe(swiped);
  });

  it.each([
    ['a mouse or a trackpad', { finger: false, enlarged: false }],
    ['a finger where a pinch has enlarged the page', { finger: true, enlarged: true }],
    ['a mouse where a pinch has enlarged the page', { finger: false, enlarged: true }],
  ])('is nothing for %s', (_what, by) => {
    expect(swipedAs(rows(3), 555, by)).toBeUndefined();
  });

  // Two rooms of 445px less the 48px that are to be seen at both ends are 842px.
  it.each([
    ['as tall as its two ends show together', 842, 'each', 'free'],
    ['a pixel taller than that', 843, undefined, undefined],
  ])('goes by the tallest shelf, which is %s', (_how, tallest, few, many) => {
    expect(swipedAs([500, tallest, 400], 445, phone)).toBe(few);
    expect(swipedAs([...rows(9), tallest], 445, phone)).toBe(many);
  });

  it.each([
    ['as tall as its two ends show together', 782, 'each'],
    ['a pixel taller than that', 783, undefined],
  ])('goes by what stands over the first, which with its margin is %s', (_how, height, swiped) => {
    expect(swipedAs(rows(3), 445, { ...phone, over: { height, margin: 60 } })).toBe(swiped);
  });
});

describe('tooTall', () => {
  // Of a room of 400px, 500 is 1.25 times.
  it.each([
    ['that fits', 400, undefined],
    ['a pixel taller than the room', 401, 'little'],
    ['of 1.25 times the room', 500, 'little'],
    ['a pixel taller than that', 501, 'far'],
  ])('says of a shelf %s how much too tall it is', (_how, height, tall) => {
    expect(tooTall(height, 400)).toBe(tall);
  });
});

describe('restThatShows', () => {
  // A phone's window: 555px between the lead and the bar.
  const phone = { top: 60, bottom: 615 };
  // A shelf 650px tall whose top is 1000px down: from its title to its foot the page goes 95px.
  const tall = { from: 940, to: 1035 };

  it.each([
    ['its title', { top: 1010, bottom: 1040 }, 940],
    ['what is just above the bar there', { top: 1530, bottom: 1555 }, 940],
    ['what the bar cuts there', { top: 1540, bottom: 1575 }, 1035],
    ['its foot', { top: 1625, bottom: 1650 }, 1035],
    ['what neither shows all of, and the title more', { top: 1020, bottom: 1590 }, 940],
    ['what neither shows all of, and the foot more', { top: 1070, bottom: 1650 }, 1035],
  ])('is at the title of a shelf too tall, or else at its foot, for %s', (_what, thing, to) => {
    expect(restThatShows(thing, phone, tall)).toBe(to);
  });

  it('is the one place of a shelf that fits, whatever is asked for', () => {
    expect(restThatShows({ top: 1640, bottom: 1660 }, phone, { from: 940, to: 940 })).toBe(940);
  });
});
