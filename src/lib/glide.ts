// How the page glides to a place that moves on while it is on its way there, as for a wheel that is
// turned fast. A browser's own smooth scroll may start from standstill for each new goal, and Chrome's
// does: one that moves on every 50ms leaves the page creeping. A glide keeps its speed. It ships to
// the browser, so it imports nothing.

/** Where the page is, in px from its top, and how fast it goes down it, in px a millisecond. */
export type Motion = { at: number; speed: number };
/** Where the page was in a frame, given by the time of that. */
export type Seen = { time: number; at: number };

// How hard the page is drawn to its goal, for each millisecond. From rest it is as good as there in
// some 0.4 seconds, as the browser's own scroll is, and it never goes past it.
const PULL = 0.018;
// It goes no slower than this (px a millisecond) before it is there. A spring alone would creep over
// its last few px, a pixel at a time.
const SLOWEST = 0.15;

/** The page after so many `ms` more on its way to `goal`: a spring, damped so as not to swing. */
export function glideOn({ at, speed }: Motion, goal: number, ms: number): Motion {
  const off = at - goal;
  const least = SLOWEST * ms;
  if (Math.abs(off) <= least && Math.abs(speed) <= SLOWEST) return { at: goal, speed: 0 };
  const push = speed + PULL * off;
  const left = Math.exp(-PULL * ms);
  const next = (speed - PULL * push * ms) * left;
  if (Math.abs(next) >= SLOWEST) return { at: goal + (off + push * ms) * left, speed: next };
  const way = Math.sign(-off);
  return { at: at + way * least, speed: way * SLOWEST };
}

/** Whether a page is at rest at `goal`. */
export const isThere = ({ at, speed }: Motion, goal: number): boolean => at === goal && speed === 0;

/**
 * How fast the page has gone from the first of the frames that it was `seen` in to the last. That took
 * it no less than `least` ms, whatever the frames say: a hand's moves are not spread evenly over them.
 */
export function speedOf(seen: readonly Seen[], least = 0): number {
  const [first] = seen;
  const last = seen.at(-1);
  if (!first || !last || last.time <= first.time) return 0;
  return (last.at - first.at) / Math.max(least, last.time - first.time);
}

/**
 * For how long the page has gone on by itself, in a frame at `now`, since it was last `seen`: a browser
 * draws its own smooth scroll a frame ahead of what it tells the page.
 */
export function takeOverMs(seen: readonly Seen[], now: number): number {
  const last = seen.at(-1);
  if (!last) return 0;
  const before = seen.at(-2) ?? last;
  return Math.max(0, now - last.time) + (last.time - before.time);
}
