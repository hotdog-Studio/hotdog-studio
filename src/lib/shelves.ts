// A page of shelves, which moves a shelf at a time: where it comes to rest, which shelf it is on, and
// what the wheel is asking for. The script (src/scripts/shelves.ts) only wires these to the page. It
// ships to the browser, so it imports nothing.

/** Down the page, or back up it. */
export type Way = 1 | -1;
/** A box's top and bottom in the window. */
export type Span = { top: number; bottom: number };
/** An element the page rests at: its top in the document, and its scroll margin above that. */
export type Place = { top: number; margin: number };

export type Layout = {
  /** What stands above the first shelf, such as an introduction. It is not a shelf. */
  over: Place | undefined;
  shelves: readonly Place[];
  /** Whether the first shelf is seen whole where the page rests with what is over it. */
  together: boolean;
  /** How far under the window's top a shelf's top comes to rest. */
  lead: number;
  /** As far as the page scrolls. */
  end: number;
};

// Heights are measured to a fraction of a pixel, so half a pixel over is no more than that.
const FITS_PX = 0.5;
// A stop this close is where the page is already.
const HERE_PX = 4;
// Less than this is no scroll at all.
const SCROLL_PX = 1;
// The header ends the lead above where a shelf rests, so a shelf a few pixels high of its place is
// still seen whole, and so is one a pixel under the bar.
const ABOVE_PX = 8;
const BELOW_PX = 1;
const WHOLE = 0.995;

const restAt = ({ top, margin }: Place, lead: number, end: number): number =>
  Math.max(0, Math.min(end, Math.round(top - lead - margin)));

/** Where the page rests for the shelf at `index`. */
export function shelfStop({ over, shelves, together, lead, end }: Layout, index: number): number {
  const place = together && index === 0 ? over : shelves[index];
  return place ? restAt(place, lead, end) : 0;
}

/** Every place the page comes to rest, from the top down, none of them twice. */
export function pageStops(layout: Layout): number[] {
  const { over, shelves, lead, end } = layout;
  const stops = [
    ...(over ? [restAt(over, lead, end)] : []),
    ...shelves.map((_, index) => shelfStop(layout, index)),
    end,
  ];
  return [...new Set(stops)].sort((a, b) => a - b);
}

/** The next stop from `here` that way, if there is one. */
export function nextStop(stops: readonly number[], here: number, way: Way): number | undefined {
  return way > 0
    ? stops.find((stop) => stop > here + HERE_PX)
    : stops.findLast((stop) => stop < here - HERE_PX);
}

/** Whether the page can move a shelf at a time: each of them must fit in the room. */
export function fitsRoom(heights: readonly number[], room: number): boolean {
  return heights.length > 0 && heights.every((height) => height <= room + FITS_PX);
}

/**
 * Whether what stands over the first shelf and that shelf, which ends at `bottom` in the document,
 * fit in the room together. The margin counts: it is room the header takes up there.
 */
export function sharesStop(over: Place, bottom: number, room: number): boolean {
  return over.margin + bottom - over.top <= room + FITS_PX;
}

const shareInView = ({ top, bottom }: Span, view: Span): number =>
  Math.max(0, Math.min(bottom, view.bottom + BELOW_PX) - Math.max(top, view.top - ABOVE_PX)) /
  (bottom - top);

/** Whether all of a shelf is seen between the lead and the bar, which is what `view` spans. */
export function isWhole(shelf: Span, view: Span): boolean {
  return shareInView(shelf, view) > WHOLE;
}

/**
 * The shelf the page is on: the topmost one that is wholly in view, or failing that the one with the
 * most of itself in view. At the end of the page it is the last one that is wholly in view: a tall
 * window shows the last two whole there, and the last would never have its turn.
 */
export function currentShelf(
  shelves: readonly Span[],
  view: Span,
  { here, end }: { here: number; end: number },
): { index: number; whole: boolean } {
  const inFull = shelves.map((shelf) => isWhole(shelf, view));
  const whole = here >= end - HERE_PX ? inFull.lastIndexOf(true) : inFull.indexOf(true);
  if (whole >= 0) return { index: whole, whole: true };
  const shares = shelves.map((shelf) => shareInView(shelf, view));
  const most = Math.max(...shares);
  // With none in view at all, the page is past the last shelf, or has not reached the first.
  const index =
    most > 0
      ? shares.indexOf(most)
      : Math.max(
          0,
          shelves.findLastIndex((shelf) => shelf.top < view.bottom),
        );
  return { index, whole: false };
}

/**
 * The rail's light to light: the last whose shelf is the current one or above it, as one light may
 * stand for several shelves. `lights` holds each light's shelf.
 */
export function litLight(lights: readonly number[], current: number): number {
  return lights.findLastIndex((shelf) => shelf <= current);
}

/**
 * Whether a wheel event is the page's to act on. With Control it zooms, with Shift it goes sideways,
 * and those are left to the browser.
 */
export function takesWheel(
  event: { deltaX: number; deltaY: number; ctrlKey: boolean; shiftKey: boolean },
  paged: boolean,
): boolean {
  const { deltaX, deltaY, ctrlKey, shiftKey } = event;
  return paged && !ctrlKey && !shiftKey && Math.abs(deltaY) > Math.abs(deltaX);
}

// What the hand on the wheel or trackpad is doing, told from its events alone.
const QUIET_MS = 160; // nothing for this long, and the next event begins a new gesture
const LEAST_PX = 4; // less than this is a hand resting on the pad
const FIRM_PX = 12; // less than this says nothing about holding on or starting again
const FALLEN = 0.6; // of the peak: sizes that have come down this far can be said to rise again
const RISE = 1.5; // times the smallest since the peak
const HOLD = 0.95; // of the size a moment before
const MOMENT_MS = 100;
const KEPT_MS = 200;

/**
 * Reads a run of wheel events. Each is given by the time it was made and its deltaY. `starts` says
 * that a gesture has begun. `holds` says that somebody is still turning or pushing: what a trackpad
 * sends after the fingers have left only ever falls, so it never holds on.
 */
export function hand(): (time: number, delta: number) => { starts: boolean; holds: boolean } {
  let last = -Infinity;
  let way = 0;
  let armed = false; // a new gesture that has not reached LEAST_PX yet
  let peak = 0;
  let low = 0; // the smallest since the peak
  let past: { time: number; size: number }[] = [];
  return (time, delta) => {
    const size = Math.abs(delta);
    const turned = Math.sign(delta) !== way && size >= LEAST_PX;
    const rose = low <= peak * FALLEN && size >= FIRM_PX && size >= low * RISE;
    if (time - last >= QUIET_MS || turned || rose) {
      armed = true;
      way = Math.sign(delta);
      peak = 0;
      past = [];
    }
    last = time;
    if (size >= peak) {
      peak = size;
      low = size;
    } else low = Math.min(low, size);
    past = [...past.filter((one) => time - one.time <= KEPT_MS), { time, size }];
    const starts = armed && size >= LEAST_PX;
    if (starts) armed = false;
    const before = past.findLast((one) => time - one.time >= MOMENT_MS);
    const holds =
      !starts && !armed && size >= FIRM_PX && before !== undefined && size >= before.size * HOLD;
    return { starts, holds };
  };
}

/** A move is over this long after the browser says the scrolling has ended (ms). */
export const SETTLE_MS = 60;
/** And this long after it began, if the browser never says so (ms). */
export const GIVE_UP_MS = 1400;

/**
 * The page's moves, one at a time, and the last thing asked for wins. A gesture of the wheel moves
 * the page one stop, and a hand that holds on moves it again once the last move is over. A gesture
 * that starts during a move waits for its end, and only one can wait; whatever else the visitor asks
 * for meanwhile drops it. The wheel waits its turn behind a move by the rail or the focus too.
 */
export function pager() {
  let read = hand();
  let waiting: Way | 0 = 0;
  let target: number | undefined; // where the move under way will end
  const heading = (here: number): number => target ?? here;
  return {
    /** The way to move a stop now, or 0. */
    wheel(time: number, delta: number): Way | 0 {
      const { starts, holds } = read(time, delta);
      const way: Way = delta < 0 ? -1 : 1;
      if (target === undefined) return starts || holds ? way : 0;
      if (starts) waiting = way;
      return 0;
    },
    /**
     * Asks for the page at `to`, when it is at `here`: a step of the wheel, the rail or the focus.
     * Says whether it must scroll, and if so a move is under way until it has `ended`.
     */
    go(to: number, here: number): boolean {
      waiting = 0;
      if (Math.abs(to - heading(here)) < SCROLL_PX) return false;
      target = to;
      return true;
    },
    /** Whether a shelf, where it is with the page at `here`, is whole once the page comes to rest. */
    sees({ top, bottom }: Span, view: Span, here: number): boolean {
      const moved = heading(here) - here;
      return isWhole({ top: top - moved, bottom: bottom - moved }, view);
    },
    /** Forgets the gesture that is waiting: the visitor has turned to something else. */
    drop(): void {
      waiting = 0;
    },
    /** The move is over. The way of the gesture that waited, or 0: none on a page not paged. */
    ended(paged: boolean): Way | 0 {
      const way = paged ? waiting : 0;
      target = undefined;
      waiting = 0;
      return way;
    },
    /** Forgets everything, as when the page is left. */
    reset(): void {
      read = hand();
      waiting = 0;
      target = undefined;
    },
  };
}
