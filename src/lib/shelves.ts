// A page of shelves, which moves a shelf at a time: where it comes to rest, which shelf it is on, and
// what the wheel or a key is asking for. The script (src/scripts/shelves.ts) only wires these to the
// page. It ships to the browser, so it imports nothing.

/**
 * What a `shelfchange` event on the document says: the shelf the page is on, and whether all of it is
 * in view.
 */
export type ShelfChange = { shelf: Element; whole: boolean };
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
// A page this close to where a scroll was bound is there. The page's end is its height less the
// window's, two rounded numbers, so on a screen scaled to 125% it can rest more than a pixel off.
const ARRIVED_PX = 2;
// The header ends the lead above where a shelf rests, so a shelf a few pixels high of its place is
// still seen whole, and so is one a pixel under the bar.
const ABOVE_PX = 8;
const BELOW_PX = 1;
const WHOLE = 0.995;

/** Where the page rests for an element by itself: its top at the lead, as far as the page scrolls. */
export const restAt = ({ top, margin }: Place, lead: number, end: number): number =>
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

/** Whether a page at `here` rests at one of its stops. */
export function atStop(stops: readonly number[], here: number): boolean {
  return stops.some((stop) => Math.abs(stop - here) <= HERE_PX);
}

/** The next stop from `here` that way, if there is one. */
export function nextStop(stops: readonly number[], here: number, way: Way): number | undefined {
  return way > 0
    ? stops.find((stop) => stop > here + HERE_PX)
    : stops.findLast((stop) => stop < here - HERE_PX);
}

/**
 * What a gesture of the wheel asks for with the page at `here` and on the shelf `current`: the stop
 * to go `to`, and the `shelf` that leads to. On the way down that is the first one after the current
 * one that rests where the page then does. In a tall window several rest at the page's end, and so
 * each has its turn, the page staying where it is for all but the first. For those it takes a gesture
 * that began after a pause with the page at rest (`fromRest`): a hand that has not let go, or was
 * quick, would otherwise be past a shelf as soon as the page is there. The way up only ever moves the
 * page, and a page that does not scroll has nothing to lead to.
 */
export function stepFrom(
  layout: Layout,
  { here, current, fromRest }: { here: number; current: number; fromRest: boolean },
  way: Way,
): { to: number | undefined; shelf: number | undefined } {
  const to = nextStop(pageStops(layout), here, way);
  const leads = way > 0 && layout.end >= SCROLL_PX && (to !== undefined || fromRest);
  if (!leads) return { to, shelf: undefined };
  const rests = to ?? here;
  const next = layout.shelves.findIndex(
    (_, index) => index > current && Math.abs(shelfStop(layout, index) - rests) <= HERE_PX,
  );
  return { to, shelf: next < 0 ? undefined : next };
}

type KeyPress = Record<'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey', boolean> & { key: string };

const isModified = ({ ctrlKey, altKey, metaKey, shiftKey }: KeyPress): boolean =>
  ctrlKey || altKey || metaKey || shiftKey;

/**
 * Which way a key steps through the shelves: 1 for the down arrow, -1 for the up arrow, and 0 for any
 * other key and for an arrow with a modifier held, which is the browser's own.
 */
export function arrowStep(press: KeyPress): Way | 0 {
  if (isModified(press)) return 0;
  if (press.key === 'ArrowDown') return 1;
  return press.key === 'ArrowUp' ? -1 : 0;
}

/**
 * Whether a key asks for a link to be opened: Enter, with no modifier, which would have the browser
 * open it elsewhere. One that `repeat`s may have been pressed on the page before.
 */
export function asksToOpen(press: KeyPress & { repeat: boolean }): boolean {
  return press.key === 'Enter' && !press.repeat && !isModified(press);
}

/**
 * What an arrow key asks for with the page at `here` and on the shelf `current`: the place to go `to`
 * and the `shelf` that is the current one there. Each press goes on by one shelf, up as well as down,
 * also where the page need not move for it. With not all of the current shelf in view (`whole`), and
 * its stop that way, the press goes to that. Beyond the last shelf there is the end of the page, and
 * above the first the top, and neither is a shelf's.
 */
export function keyStep(
  layout: Layout,
  { here, current, whole }: { here: number; current: number; whole: boolean },
  way: Way,
): { to: number; shelf: number | undefined } {
  const ahead = !whole && (shelfStop(layout, current) - here) * way > HERE_PX;
  const shelf = ahead ? current : current + way;
  if (layout.shelves[shelf]) return { to: shelfStop(layout, shelf), shelf };
  return { to: way > 0 ? layout.end : (pageStops(layout)[0] ?? 0), shelf: undefined };
}

/** What stands over the first shelf. Its margin is room the header takes up where the page rests with it. */
type Over = { height: number; margin: number };

const tallest = (heights: readonly number[], over?: Over): number =>
  Math.max(over ? over.height + over.margin : 0, ...heights);

/**
 * Whether the page can move a shelf at a time: each shelf must fit in the room, and what stands over
 * the first with its margin.
 */
export function fitsRoom(heights: readonly number[], room: number, over?: Over): boolean {
  return heights.length > 0 && tallest(heights, over) <= room + FITS_PX;
}

/**
 * How a finger's flick moves a page: to each shelf in turn, or `free`, so that it may go past several.
 * On a long list one row for each flick would be slow going, and a phone shows no rail to go by.
 */
export type Swiped = 'each' | 'free';

// The most shelves that a finger goes through one at a time.
const EACH_UP_TO = 8;
// A line of text or two: seen from both ends of a shelf, so that what the edge of the window cuts at
// the one is whole at the other.
const SEEN_TWICE_PX = 48;

/**
 * How a page of shelves of these `heights` is moved by the main pointer where that is a finger. The
 * browser's own snapping does it, and need not let the page rest between the two ends of a shelf
 * taller than the room. So a page is moved like that only where the views at the two ends together
 * show all of each shelf, and of what stands over the first. A page that a pinch has enlarged is moved
 * about freely.
 */
export function swipedAs(
  heights: readonly number[],
  room: number,
  { finger, enlarged, over }: { finger: boolean; enlarged: boolean; over?: Over | undefined },
): Swiped | undefined {
  if (!finger || enlarged || heights.length === 0) return undefined;
  if (tallest(heights, over) > room * 2 - SEEN_TWICE_PX) return undefined;
  return heights.length <= EACH_UP_TO ? 'each' : 'free';
}

// Up to this many times the room, a flick from a shelf's title may pass its foot.
const LITTLE = 1.25;

/**
 * How much too tall a shelf is for the room, if it is. Where a finger moves the page, such a shelf has
 * a stop at its foot as well as at its title. The one at the foot of a shelf `far` too tall holds a
 * flick, as the one at a title does.
 */
export function tooTall(height: number, room: number): 'little' | 'far' | undefined {
  if (height <= room + FITS_PX) return undefined;
  return height > room * LITTLE ? 'far' : 'little';
}

/**
 * Whether anything of what ends at `bottom` in the document is still in view under the lead when the
 * page rests at its end: it can then be read there, so it must not fade on its way out.
 */
export function staysInView(bottom: number, end: number, lead: number): boolean {
  return bottom - end > lead;
}

/**
 * Whether what stands over the first shelf and that shelf, which ends at `bottom` in the document,
 * fit in the room together. The margin counts: it is room the header takes up there.
 */
export function sharesStop(over: Place, bottom: number, room: number): boolean {
  return over.margin + bottom - over.top <= room + FITS_PX;
}

// Where a box is once the page has scrolled on by so much.
const scrolledOn = ({ top, bottom }: Span, by: number): Span => ({
  top: top - by,
  bottom: bottom - by,
});

const shareInView = ({ top, bottom }: Span, view: Span): number =>
  Math.max(0, Math.min(bottom, view.bottom + BELOW_PX) - Math.max(top, view.top - ABOVE_PX)) /
  (bottom - top);

/** Whether all of a shelf is seen between the lead and the bar, which is what `view` spans. */
export function isWhole(shelf: Span, view: Span): boolean {
  return shareInView(shelf, view) > WHOLE;
}

/**
 * Where a page that a finger moves is to rest to show `thing`, given where that is in the document:
 * at the top (`from`) or at the end (`to`) of what holds it, which are one where that fits in the
 * room. It is the one that shows more of the thing, and the top where both show as much.
 */
export function restThatShows(
  thing: Span,
  view: Span,
  { from, to }: { from: number; to: number },
): number {
  const shown = (at: number): number => shareInView(scrolledOn(thing, at), view);
  return shown(from) >= shown(to) ? from : to;
}

/**
 * The shelf the page is on: the one `led` to, as by the wheel, a light or the focus, while it is
 * wholly in view; otherwise the topmost one that is, or failing that the one with the most of itself
 * in view. At the end of the page it is the last one that is wholly in view: a tall window shows
 * several whole there, and a page scrolled there by its scroll bar, a finger or a key has reached the
 * last. A page that does not scroll is at no such end.
 */
export function currentShelf(
  shelves: readonly Span[],
  view: Span,
  { here, end }: { here: number; end: number },
  led?: number,
): { index: number; whole: boolean } {
  const inFull = shelves.map((shelf) => isWhole(shelf, view));
  if (led !== undefined && inFull[led]) return { index: led, whole: true };
  const atEnd = end >= SCROLL_PX && here >= end - HERE_PX;
  const whole = atEnd ? inFull.lastIndexOf(true) : inFull.indexOf(true);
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
  // A light whose shelf is not on the page has -1 for one, and is never lit.
  return lights.findLastIndex((shelf) => shelf >= 0 && shelf <= current);
}

// A page at its own size may be said to be at a scale a hair over 1.
const ZOOMED = 1.01;

/**
 * Whether a pinch has enlarged the page, which is at `scale`. The window then shows a part of what it
 * did, and is moved about over the page to see the rest. That page is not paged: it would snap back
 * to a stop from wherever the visitor had moved it.
 */
export const isEnlarged = (scale = 1): boolean => scale >= ZOOMED;

/**
 * Whether a wheel event is the page's to take: on a paged page to act on, and on any page to drop
 * while a cartridge is on its way (`plugging`). With Control it zooms, with Shift it goes sideways,
 * and those are left to the browser.
 */
export function takesWheel(
  event: { deltaX: number; deltaY: number; ctrlKey: boolean; shiftKey: boolean },
  paged: boolean,
  plugging = false,
): boolean {
  const { deltaX, deltaY, ctrlKey, shiftKey } = event;
  return (paged || plugging) && !ctrlKey && !shiftKey && Math.abs(deltaY) > Math.abs(deltaX);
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
 * that a gesture has begun, and `paused` that it began after a pause and not by a turn or a rise in
 * size: a busy page may be told of two notches in one event, which is such a rise. `holds` says that
 * somebody is still turning or pushing: what a trackpad sends after the fingers have left only ever
 * falls, so it never holds on.
 */
export function hand(): (
  time: number,
  delta: number,
) => { starts: boolean; paused: boolean; holds: boolean } {
  let last = -Infinity;
  let way = 0;
  let armed = false; // a new gesture that has not reached LEAST_PX yet
  let quiet = false; // whether nothing came for QUIET_MS before that gesture
  let peak = 0;
  let low = 0; // the smallest since the peak
  let past: { time: number; size: number }[] = [];
  return (time, delta) => {
    const size = Math.abs(delta);
    const turned = Math.sign(delta) !== way && size >= LEAST_PX;
    const rose = low <= peak * FALLEN && size >= FIRM_PX && size >= low * RISE;
    const pause = time - last >= QUIET_MS;
    if (pause || turned || rose) {
      quiet = pause || (armed && quiet);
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
    return { starts, paused: starts && quiet, holds };
  };
}

// How long after the last word of a move it is over (ms): after the browser has said that the scroll
// there has ended;
const SETTLE_MS = 60;
// after the page last scrolled, which is all there is to go by in a browser that does not say so, or
// where the visitor has taken the page elsewhere (longer, because a page still on its way is silent
// too, between two frames of a busy one);
const STILL_MS = 150;
// and after it was asked for, should the page never scroll: it is then asked for once more (`again`).
const GIVE_UP_MS = 1400;

// The keys with which a browser scrolls the page.
const SCROLL_KEYS = ['Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', ' '];

/**
 * The page's moves, one at a time, and the last thing asked for wins. A gesture of the wheel moves
 * the page one stop, and a hand that holds on moves it again once the last move is over. A gesture
 * that starts during a move waits for its end, and only one can wait; whatever else the visitor asks
 * for meanwhile drops it. The wheel waits its turn behind a move by the rail or the focus too. To
 * lead to another shelf where the page stays, though, a gesture must begin after a pause with the page
 * at rest (`fromRest`). The pager also remembers which shelf the wheel, a light or the focus led to,
 * and what had the focus when the window lost it.
 */
export function pager() {
  let read = hand();
  let fromRest = false; // whether the wheel's last event began one after a pause, with no move under way
  let waiting: Way | 0 = 0;
  let target: number | undefined; // where the move under way will end
  let taken = false; // whether the visitor has scrolled the page elsewhere with a key since it began
  let unheard = false; // whether it has been asked for once, and nothing has been heard of it since
  let led: { index: number; to: number; arrived: boolean } | undefined;
  let left: unknown; // what had the focus when the window lost it
  const heading = (here: number): number => target ?? here;
  // Where a key finds the page: where the move under way is bound, unless a key has scrolled the page
  // elsewhere since.
  const keyed = (here: number): number => (taken ? here : heading(here));
  return {
    /** The way to move a stop now, or 0. */
    wheel(time: number, delta: number): Way | 0 {
      const { starts, paused, holds } = read(time, delta);
      fromRest = paused && target === undefined;
      const way: Way = delta < 0 ? -1 : 1;
      if (target === undefined) return starts || holds ? way : 0;
      if (starts) waiting = way;
      return 0;
    },
    /**
     * Whether the wheel's last event began a gesture after a pause with the page at rest. It did not
     * where the wheel is still turning, or where the gesture had to wait for the end of a move.
     */
    fromRest(): boolean {
      return fromRest;
    },
    /** Where the move under way is bound, if one is. */
    bound(): number | undefined {
      return target;
    },
    /**
     * Where the move under way is to go on to, should the browser's own scroll to what takes the
     * focus have stopped it: where it is bound, unless a key has scrolled the page elsewhere since.
     */
    goesOn(): number | undefined {
      return taken ? undefined : target;
    },
    /**
     * How many frames after something has taken the focus the page is to follow it. The browser's own
     * scroll to that comes before the first, and stops a move under way. Until that frame is drawn,
     * Chrome drops a smooth scroll to where the stopped one was bound, and the page would stay between
     * two stops: so with a move under way it is the second.
     */
    followsIn(): 1 | 2 {
      return target === undefined ? 1 : 2;
    },
    /**
     * In how many ms the move under way is over if nothing more is heard of it: from when it was
     * `asked` for, or from a `scroll` or `scrollend` of the page, which is at `here`. `drawn` says
     * that a frame must then be drawn too with nothing heard: a machine may take longer than that
     * from one frame to the next, and a page still on its way says so before a frame's callbacks.
     * Undefined where that says nothing about its end: with no move under way, and for the end of a
     * scroll that another replaced, which may be said with the page still on its way.
     */
    overIn(
      what: 'asked' | 'scroll' | 'scrollend',
      here: number,
    ): { ms: number; drawn: boolean } | undefined {
      if (target === undefined) return undefined;
      if (what !== 'asked') unheard = false;
      if (what === 'scroll') return { ms: STILL_MS, drawn: true };
      const off = Math.abs(here - target);
      // A scroll to where the page is already may end with nothing said.
      if (what === 'asked') return { ms: off < SCROLL_PX ? SETTLE_MS : GIVE_UP_MS, drawn: false };
      return off <= ARRIVED_PX ? { ms: SETTLE_MS, drawn: false } : undefined;
    },
    /** Whether no move is under way and nothing has been led to. */
    idle(): boolean {
      return target === undefined && led === undefined;
    },
    /**
     * Asks for the page at `to`, when it is at `here`: a step of the wheel, the rail or the focus.
     * Says whether it must scroll, and if so a move is under way until it has `ended`. With a move
     * under way it must scroll even to where that one was bound: the browser's own scrolling may
     * have taken the page elsewhere since. What that move led to is then kept.
     */
    go(to: number, here: number): boolean {
      waiting = 0;
      if (to !== target) led = undefined;
      if (target === undefined && Math.abs(to - here) < SCROLL_PX) return false;
      target = to;
      taken = false;
      unheard = true;
      return true;
    },
    /**
     * Where the page is to be asked for once more, as the time of the move under way is up with the
     * page at `here`: where that was bound, if the page has not scrolled at all since. A browser may
     * drop a scroll without a word: WebKit does, until it has done with loading a page that it has
     * opened at the part its address names. It is the same move, so what it led to and the gesture that
     * waits for it are kept. A page that no longer `snaps` to stops is not asked for one.
     */
    again(here: number, snaps: boolean): number | undefined {
      const lost = unheard && !taken && snaps;
      unheard = false;
      if (!lost || target === undefined || Math.abs(here - target) <= ARRIVED_PX) return undefined;
      return target;
    },
    /** The wheel, a light or the focus has led to the shelf at `index`, the page being at `here`. */
    lead(index: number, here: number): void {
      led = { index, to: heading(here), arrived: false };
    },
    /**
     * The browser has jumped to the shelf at `index` by itself, to rest at `to`, as for a link
     * within the page: that ends a move under way.
     */
    jumped(index: number, to: number): void {
      waiting = 0;
      target = undefined;
      led = { index, to, arrived: false };
    },
    /**
     * The shelf led to, while the page rests where that took it: none on the way there, and none
     * once the page has left, or where the move ended elsewhere.
     */
    leads(here: number): number | undefined {
      if (!led) return undefined;
      if (Math.abs(here - led.to) <= HERE_PX) {
        led.arrived = true;
        return led.index;
      }
      if (led.arrived || target === undefined) led = undefined;
      return undefined;
    },
    /** Whether a shelf, where it is with the page at `here`, is whole once the page comes to rest. */
    sees(shelf: Span, view: Span, here: number): boolean {
      return isWhole(scrolledOn(shelf, heading(here) - here), view);
    },
    /**
     * Where a key finds the page, whose `shelves` are where they are with it at `here`, and on which
     * of them: where the move under way is bound, so that quick presses add up.
     */
    finds(
      shelves: readonly Span[],
      view: Span,
      { here, end }: { here: number; end: number },
    ): { here: number; current: number; whole: boolean } {
      const there = keyed(here);
      const on = led && Math.abs(there - led.to) <= HERE_PX ? led.index : undefined;
      const boxes = shelves.map((shelf) => scrolledOn(shelf, there - here));
      const { index, whole } = currentShelf(boxes, view, { here: there, end }, on);
      return { here: there, current: index, whole };
    },
    /**
     * Whether any of a thing, where it is with the page at `here`, is in view where a key finds the
     * page. A few pixels are none of it: the page may rest that far off its stop.
     */
    shows(thing: Span, view: Span, here: number): boolean {
      const { top, bottom } = scrolledOn(thing, keyed(here) - here);
      return Math.min(bottom, view.bottom) - Math.max(top, view.top) > HERE_PX;
    },
    /**
     * Forgets the gesture that is waiting: the visitor has turned to something else, with `key` where
     * it was the press of one.
     */
    drop(key?: string): void {
      waiting = 0;
      left = undefined;
      if (key !== undefined && SCROLL_KEYS.includes(key)) taken = true;
    },
    /** The window has lost the focus, which `focused` had. */
    away(focused: unknown): void {
      left = focused;
    },
    /**
     * Whether `focused` takes the focus only because the window has it again: browsers give it back
     * to what had it, and say so as they do of any other move of the focus.
     */
    back(focused: unknown): boolean {
      const returned = focused != null && focused === left;
      left = undefined;
      return returned;
    },
    /** The move is over. The way of the gesture that waited, or 0: none on a page not paged. */
    ended(paged: boolean): Way | 0 {
      const way = paged ? waiting : 0;
      target = undefined;
      waiting = 0;
      return way;
    },
    /**
     * Forgets what was under way, as when the page is left. The shelf led to is kept: a page back
     * from the browser's cache is where it was, and `leads` drops it if it is not. So is what has
     * the focus, `focused`, which the browser may then give the focus again.
     */
    reset(focused?: unknown): void {
      read = hand();
      waiting = 0;
      target = undefined;
      left = focused;
    },
  };
}
