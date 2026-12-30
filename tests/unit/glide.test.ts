import { describe, expect, it } from 'vitest';
import { glideOn, isThere, speedOf, takeOver, type Motion, type Seen } from '../../src/lib/glide';

const FRAME_MS = 16;
const REST: Motion = { at: 0, speed: 0 };

// Frame after frame of a glide, whose goal is asked for at each.
function glide(from: Motion, goalAt: (ms: number) => number, frames = 60): Motion[] {
  const seen: Motion[] = [];
  let now = from;
  for (let frame = 1; frame <= frames; frame += 1) {
    now = glideOn(now, goalAt(frame * FRAME_MS), FRAME_MS);
    seen.push(now);
  }
  return seen;
}
const steps = (from: Motion, seen: readonly Motion[]): number[] =>
  seen.map(({ at }, index) => at - (seen[index - 1] ?? from).at);

describe('glideOn', () => {
  it.each([
    ['down the page', 500],
    ['up it', -500],
  ])('comes to its goal %s from rest in under half a second, and never goes past it', (_, goal) => {
    const seen = glide(REST, () => goal);
    const past = seen.filter(({ at }) => Math.abs(at) > Math.abs(goal));
    expect(past).toEqual([]);
    const there = seen.findIndex((one) => isThere(one, goal));
    expect((there + 1) * FRAME_MS).toBeGreaterThan(300);
    expect((there + 1) * FRAME_MS).toBeLessThan(500);
  });

  it('is at the same place however its time is cut into frames', () => {
    const moving = { at: 120, speed: 2 };
    const inOne = glideOn(moving, 900, 80);
    const inFive = [1, 2, 3, 4, 5].reduce((now) => glideOn(now, 900, 16), moving);
    expect(inFive.at).toBeCloseTo(inOne.at, 6);
    expect(inFive.speed).toBeCloseTo(inOne.speed, 6);
  });

  // A smooth scroll of the browser's own may begin from standstill each time.
  it('never slows down while its goal moves on in quick steps', () => {
    const seen = glide(REST, (ms) => 500 * Math.min(12, Math.ceil(ms / 50)), 37);
    const gone = steps(REST, seen);
    const slower = gone.filter((step, index) => step < (gone[index - 1] ?? 0) * 0.8);
    expect(slower).toEqual([]);
  });

  it('goes on at the speed it has, for a goal further on', () => {
    // Half of the way through a move of 500px, at 2.5px a millisecond.
    const [step = 0] = steps(
      { at: 250, speed: 2.5 },
      glide({ at: 250, speed: 2.5 }, () => 1000),
    );
    expect(step).toBeGreaterThan(2.5 * FRAME_MS * 0.9);
  });

  it('turns round for a goal behind it, with no jump', () => {
    const from = { at: 250, speed: 2.5 };
    const seen = glide(from, () => 0);
    expect(seen[0]?.at).toBeGreaterThan(250);
    expect(seen.at(-1)?.at).toBeCloseTo(0, 0);
    const jumps = steps(from, seen).filter((step) => Math.abs(step) > 2.5 * FRAME_MS);
    expect(jumps).toEqual([]);
  });

  // A pixel for each frame that a fast screen draws, and more on a slow one.
  it('does not creep over the last few pixels', () => {
    const slow = steps(
      REST,
      glide(REST, () => 500),
    ).filter((step) => step > 0 && step < 1);
    expect(slow.length).toBeLessThanOrEqual(1);
  });

  it('does not stop at its goal where it passes that at speed', () => {
    const { at, speed } = glideOn({ at: 499, speed: 3 }, 500, FRAME_MS);
    expect(at).toBeGreaterThan(500);
    expect(speed).toBeGreaterThan(0);
  });

  // Such as the first after the page was in a tab behind another, or after a stall.
  it.each([13, 19, 25, 300])(
    'is as far on after one frame as long as %i as after those',
    (frames) => {
      for (const off of [5, 200, 500, 1500]) {
        for (const speed of [0, 3]) {
          const from = { at: 1000 - off, speed };
          const many = glide(from, () => 1000, frames).at(-1) ?? from;
          const { at } = glideOn(from, 1000, frames * FRAME_MS);
          expect(Math.abs(at - many.at), `from ${off}px short at ${speed}`).toBeLessThan(10);
        }
      }
    },
  );

  it('is not past its goal after a frame as long as a visit to another tab', () => {
    expect(glideOn({ at: 400, speed: 3 }, 1000, 5000)).toEqual({ at: 1000, speed: 0 });
    expect(glideOn({ at: 400, speed: -6 }, -1100, 30_000)).toEqual({ at: -1100, speed: 0 });
  });

  it('stays where it is while no time passes', () => {
    expect(glideOn({ at: 120, speed: 2 }, 900, 0)).toEqual({ at: 120, speed: 2 });
  });
});

describe('isThere', () => {
  it.each([
    ['at rest on its goal', { at: 500, speed: 0 }, true],
    ['at rest short of it', { at: 499, speed: 0 }, false],
    ['passing it', { at: 500, speed: 1.5 }, false],
  ])('is so of a page %s: %s', (_where, motion, there) => {
    expect(isThere(motion, 500)).toBe(there);
  });
});

describe('speedOf', () => {
  it('is how far the page went over the frames it was seen in, by how long they took', () => {
    const seen = [
      { time: 100, at: 0 },
      { time: 116, at: 8 },
      { time: 132, at: 64 },
    ];
    expect(speedOf(seen)).toBe(2);
    expect(speedOf(seen.map(({ time, at }) => ({ time, at: -at })))).toBe(-2);
  });

  it.each([
    ['nothing', []],
    ['one frame', [{ time: 100, at: 20 }]],
    [
      'the same frame twice',
      [
        { time: 100, at: 20 },
        { time: 100, at: 60 },
      ],
    ],
  ])('is none for a page seen in %s', (_what, seen) => {
    expect(speedOf(seen)).toBe(0);
  });

  // Of a finger that goes 16px in 16ms, a screen that draws every 6ms has all of that in one frame.
  it('goes by no less time than is asked for, as what comes in one frame may have taken longer', () => {
    const oneFrame = [
      { time: 100, at: 0 },
      { time: 106, at: 16 },
    ];
    expect(speedOf(oneFrame, 32)).toBe(0.5);
    const longer = [
      { time: 100, at: 0 },
      { time: 150, at: 100 },
    ];
    expect(speedOf(longer, 32)).toBe(2);
    expect(speedOf([{ time: 100, at: 20 }], 32)).toBe(0);
  });
});

describe('takeOver', () => {
  const seen = [
    { time: 100, at: 0 },
    { time: 116, at: 40 },
    { time: 132, at: 80 },
  ];
  const STANDSTILL = { speed: 0, ms: 0 };

  // The page told of a scroll in one frame is shown a frame further on already.
  it('goes on at the speed that the page has, from a frame further on', () => {
    expect(takeOver(seen, 132)).toEqual({ speed: 2.5, ms: 16 });
    expect(takeOver(seen.slice(1), 132)).toEqual({ speed: 2.5, ms: 16 });
  });

  // As Firefox does now and then in the middle of its own smooth scroll.
  it('keeps to that speed where a frame tells of two at once, and the next of nothing', () => {
    const two = { time: 132, at: 120 };
    const [first, second] = seen;
    expect(takeOver([first, second, two] as Seen[], 148)).toEqual({ speed: 2.5, ms: 16 });
    const next = { time: 164, at: 160 };
    expect(takeOver([second, two, next] as Seen[], 164)).toEqual({ speed: 2.5, ms: 17 });
  });

  // The end of a move is known only some time after the last scroll of it.
  it.each([
    ['three frames', 180],
    ['ten', 292],
  ])('sets off from standstill where the page was last seen to move %s ago', (_long, now) => {
    expect(takeOver(seen, now)).toEqual(STANDSTILL);
  });

  it('sets off from standstill where the page was seen in one frame alone, or in none', () => {
    expect(takeOver(seen.slice(2), 132)).toEqual(STANDSTILL);
    expect(takeOver([], 132)).toEqual(STANDSTILL);
  });

  it('takes a frame to be no longer than a screen’s, also after a stall', () => {
    const stalled = [
      { time: 100, at: 0 },
      { time: 300, at: 400 },
    ];
    expect(takeOver(stalled, 300)).toEqual({ speed: 2, ms: 17 });
  });
});
