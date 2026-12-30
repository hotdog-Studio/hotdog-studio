/*
 * A page of shelves. It marks the shelf the page is on, lights that shelf's light in the rail and
 * says so with a `shelfchange` event on the document. Where all of it fits, and no pinch has
 * enlarged the page (data-paged on <html>), it also moves the page a shelf at a time for the wheel,
 * the up and down arrows, the keyboard's focus and the rail. Where a finger is the main pointer
 * (data-swiped) the browser moves the page and the stylesheet says where it rests, also where not all
 * of it fits; the script then only brings what takes the focus into view. On any page of shelves
 * Enter opens the card of the shelf the page is on, and the left and right arrows go along the cards
 * of a shelf that has several. It writes attributes and scrolls the window, and touches no `style`.
 * The decisions are in lib/shelves.ts, and this wires them to the page.
 */
import { arrowTurn, turnedFront } from '../lib/card-deck';
import { glideOn, isThere, speedOf, takeOver, type Motion, type Seen } from '../lib/glide';
import {
  arrowStep,
  asksToOpen,
  atStop,
  currentShelf,
  fitsRoom,
  isEnlarged,
  isSwiped,
  keyStep,
  litLight,
  NONE_PASSED,
  pager,
  pageStops,
  passedBy,
  restAt,
  restThatShows,
  sharesStop,
  shelfStop,
  staysInView,
  stepFrom,
  takesWheel,
  tooTall,
  type Layout,
  type Passed,
  type Place,
  type ShelfChange,
  type Way,
} from '../lib/shelves';

// What opens a page: a shelf itself, or each card of a shelf that has several.
const CARD = '[data-plug-card]';

// Further than this from where a glide put it, the page has been moved by something else.
const ASTRAY_PX = 2;

// How fast a finger goes is told from the page's last frames: for so long back, and over no less than
// this.
const FINGER_MS = 50;
const TOLD_MS = 30;
// Without a scroll for so long a finger has come to rest.
const RESTING_MS = 50;
// So long after it has let go, the browser has settled where the page is going.
const RESTED_MS = 150;

// A flick goes up to six shelves, and two more may be in view there.
const NEAR = 8;

const linkOf = (card: Element | undefined): HTMLAnchorElement | null | undefined =>
  card?.querySelector<HTMLAnchorElement>('a[href]');

// The cards of a shelf, or the shelf itself where it is one. A narrow window leaves out some photos.
const cardsOf = (shelf: Element | undefined): Element[] => {
  if (shelf?.matches(CARD)) return [shelf];
  const cards = [...(shelf?.querySelectorAll(CARD) ?? [])];
  return cards.filter((card) => card.getClientRects().length > 0);
};

// The card that a shelf shows first: the one in front of a deck, or the first of a row.
const cardOf = (shelf: Element | undefined): Element | undefined => {
  const cards = cardsOf(shelf);
  return cards.find((card) => card.matches('[data-pos="0"]')) ?? cards[0];
};

// Whether what has the focus is a link or a button, which takes a key itself. The page's body has the
// focus while nothing else does, and a shelf has it once a light has led there: neither takes a key.
const isControl = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement && element.tabIndex >= 0;

function enhance(holder: Element): void {
  const root = document.documentElement;
  const over = document.querySelector<HTMLElement>('[data-shelf-over]');
  const shelves = [...holder.querySelectorAll<HTMLElement>('[data-shelf]')];
  const [first] = shelves;
  if (!first) return;
  const footer = document.querySelector<HTMLElement>('.site-footer');
  const lights = [...document.querySelectorAll<HTMLAnchorElement>('.shelf-rail a')];
  const lightShelves = lights.map((light) =>
    shelves.findIndex((shelf) => light.getAttribute('href') === `#${shelf.id}`),
  );

  // The lead and the bar are the page's scroll padding, which the stylesheet sets.
  const measure = () => {
    const style = getComputedStyle(root);
    const lead = parseFloat(style.scrollPaddingTop) || 0;
    const bar = parseFloat(style.scrollPaddingBottom) || 0;
    return { lead, bar, view: { top: lead, bottom: innerHeight - bar } };
  };
  const place = (element: Element): Place => ({
    top: element.getBoundingClientRect().top + scrollY,
    margin: parseFloat(getComputedStyle(element).scrollMarginTop) || 0,
  });
  const pageEnd = (): number => Math.max(0, root.scrollHeight - innerHeight);
  const layout = (): Layout => ({
    over: over ? place(over) : undefined,
    shelves: shelves.map(place),
    together: first.hasAttribute('data-shelf-under'),
    lead: measure().lead,
    end: pageEnd(),
  });
  // Whether this script moves the page, from stop to stop. A finger moves it too, and a page that is
  // swiped snaps to its stops whether or not it is paged.
  const paged = (): boolean => root.hasAttribute('data-paged');
  const snaps = (): boolean => paged() || root.hasAttribute('data-swiped');
  const pages = pager();
  // The time of the frame that is being drawn.
  const frameTime = (): number => Number(document.timeline.currentTime ?? 0);
  // While a cartridge is on its way to or from the slot (scripts/plug-in.ts) the page stays where it
  // is: a move would carry the cartridge away from the slot.
  const plugging = (): boolean => document.querySelector('[data-plugging]') !== null;

  // Where a jump to a shelf's address puts the page. Where it snaps, that is the shelf's stop, on
  // which the snapping puts the jump too. Where it does not, the jump goes to the shelf itself, also
  // to one that shares its stop with what is over it.
  const jumpsTo = (index: number, shelf: Element): number =>
    snaps() ? shelfStop(layout(), index) : restAt(place(shelf), measure().lead, pageEnd());

  // Whether a pinch had enlarged the page when it was last fitted.
  let enlarged = false;
  const enlargedNow = (): boolean => isEnlarged(window.visualViewport?.scale);
  const finger = matchMedia('(pointer: coarse)');
  const write = (element: Element, name: string, value: string | undefined): void => {
    if (value === undefined) element.removeAttribute(name);
    else element.setAttribute(name, value);
  };
  const fit = (): void => {
    enlarged = enlargedNow();
    const { lead, bar } = measure();
    // Of the height the page is laid out in, which a phone's toolbar that comes and goes leaves alone.
    const room = root.clientHeight - lead - bar;
    first.toggleAttribute(
      'data-shelf-under',
      over !== null &&
        sharesStop(place(over), first.getBoundingClientRect().bottom + scrollY, room),
    );
    // offsetHeight is the height as laid out, even of something drawn smaller as it goes.
    const above = over ? { height: over.offsetHeight, margin: place(over).margin } : undefined;
    const heights = shelves.map((shelf) => shelf.offsetHeight);
    root.toggleAttribute('data-paged', !enlarged && fitsRoom(heights, room, above));
    const by = { finger: finger.matches, enlarged, over: above };
    root.toggleAttribute('data-swiped', isSwiped(heights, room, by));
    shelves.forEach((shelf, index) => {
      write(shelf, 'data-shelf-tall', tooTall(heights[index] ?? 0, room));
    });
    // What can still be read at the page's end does not fade (styles/shelves.css).
    const end = pageEnd();
    for (const element of over ? [over, ...shelves] : shelves) {
      const bottom = place(element).top + element.offsetHeight;
      element.toggleAttribute('data-shelf-stays', staysInView(bottom, end, lead));
    }
  };

  // The shelf the page is on at this moment. What `settle` keeps is from the last frame.
  const current = (): ReturnType<typeof currentShelf> => {
    const boxes = shelves.map((shelf) => shelf.getBoundingClientRect());
    const rest = { here: scrollY, end: pageEnd() };
    return currentShelf(boxes, measure().view, rest, pages.leads(scrollY));
  };

  let at = -1;
  let whole = false;
  // The pictures that the shelves which a fast hand can bring next show first are fetched before it
  // does. A browser by itself begins some three shelves ahead, and those further on would come by empty.
  // It is for when the page has loaded, so that what is in view comes first.
  const fetchNear = (): void => {
    if (document.readyState !== 'complete') return;
    for (const shelf of shelves.slice(Math.max(0, at - NEAR), at + NEAR + 1)) {
      const late = cardOf(shelf)?.querySelector<HTMLImageElement>('img[loading="lazy"]');
      if (late) late.loading = 'eager';
    }
  };
  addEventListener('load', fetchNear);
  const settle = (): void => {
    const now = current();
    if (now.index === at && now.whole === whole) return;
    at = now.index;
    whole = now.whole;
    const shelf = shelves[at] ?? first;
    fetchNear();
    shelves.forEach((other) => other.toggleAttribute('data-shelf-current', other === shelf));
    const lit = litLight(lightShelves, at);
    lights.forEach((light, index) => {
      if (index === lit) light.setAttribute('aria-current', 'true');
      else light.removeAttribute('aria-current');
    });
    const detail: ShelfChange = { shelf, whole };
    document.dispatchEvent(new CustomEvent('shelfchange', { detail }));
  };

  let frame = 0;
  let resized = false;
  // Once a frame at most, however many events ask.
  const later = (refit: boolean): void => {
    resized ||= refit;
    frame ||= requestAnimationFrame(() => {
      if (resized) fit();
      frame = 0;
      resized = false;
      settle();
    });
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let release: number | undefined;
  // The frame that must be drawn with nothing heard of the move, where one must (`overIn`).
  let drawn = 0;
  const hold = (): void => {
    window.clearTimeout(release);
    cancelAnimationFrame(drawn);
  };
  const rested = (): void => {
    const again = plugging() ? undefined : pages.again(scrollY, snaps());
    if (again === undefined) pages.ended();
    else ask(again);
  };
  // Each word of the move under way puts off its end, or brings it near.
  const heard = (what: Parameters<typeof pages.overIn>[0]): void => {
    const over = pages.overIn(what, scrollY);
    if (!over) return;
    hold();
    release = window.setTimeout(() => {
      if (over.drawn) drawn = requestAnimationFrame(rested);
      else rested();
    }, over.ms);
  };
  // Where the last frames of a smooth scroll of the browser's own had the page.
  let seen: Seen[] = [];
  const ask = (to: number): void => {
    seen = [];
    heard('asked');
    window.scrollTo({ top: to, behavior: reduced.matches ? 'auto' : 'smooth' });
  };

  // A move that the wheel or a key takes further while it is under way goes on as a glide, at the
  // speed that the page has (lib/glide.ts). It is bound for wherever the pager's move is, and the
  // stylesheet has the page snap to nothing meanwhile (data-gliding).
  let glide: { frame: number; last?: { time: number; motion: Motion; at: number } } | undefined;
  const land = (): void => {
    if (!glide) return;
    cancelAnimationFrame(glide.frame);
    glide = undefined;
    root.removeAttribute('data-gliding');
  };
  const glideFrame = (now: number): void => {
    const goal = pages.goesOn();
    if (!glide || goal === undefined || plugging() || !paged()) {
      land();
      return;
    }
    const { last } = glide;
    if (last && Math.abs(scrollY - last.at) > ASTRAY_PX) {
      land();
      return;
    }
    const { speed, ms } = takeOver(seen, now);
    const motion = last
      ? glideOn(last.motion, goal, now - last.time)
      : glideOn({ at: scrollY, speed }, goal, ms);
    const there = isThere(motion, goal);
    // Not before: this alone stops a smooth scroll of the browser's own.
    if (!last) root.toggleAttribute('data-gliding', true);
    root.scrollTop = there ? goal : motion.at;
    glide.last = { time: now, motion, at: scrollY };
    if (there) land();
    else glide.frame = requestAnimationFrame(glideFrame);
  };
  const glideOnward = (): void => {
    heard('asked');
    glide ??= { frame: requestAnimationFrame(glideFrame) };
  };

  const go = (to: number): void => {
    if (plugging() || !pages.go(to, scrollY)) return;
    if (glide) glideOnward();
    else ask(to);
  };
  // As `go`, for what takes a move under way further.
  const goOn = (to: number): void => {
    const underWay = pages.bound() !== undefined;
    if (!underWay || reduced.matches) go(to);
    else if (!plugging() && pages.go(to, scrollY)) glideOnward();
  };
  const step = (by: number): void => {
    if (plugging()) return;
    const { to, shelf } = stepFrom(layout(), { ...found(), leadsOn: pages.leadsOn() }, by);
    if (to !== undefined) goOn(to);
    if (shelf === undefined) return;
    // After the move is asked for, which forgets what was led to before.
    pages.lead(shelf, scrollY);
    // Where the page stays, no scroll will ask for this.
    later(false);
  };

  // A flick goes as far as the finger is fast: what that carries the page past is no place for it to
  // rest (data-shelf-passed) until it has come to rest beyond. How far the same flick would go
  // otherwise is anyone's guess: Chrome goes by how much of a frame was left when the finger let go.
  const rows = over ? [over, ...shelves] : shelves;
  let passed = NONE_PASSED;
  const pass = (now: Passed): void => {
    const { foot, from, to } = now;
    if (foot === passed.foot && from === passed.from && to === passed.to) return;
    passed = now;
    rows.forEach((row, index) => {
      const part = index === foot ? 'foot' : index >= from && index < to ? 'all' : undefined;
      write(row, 'data-shelf-passed', part);
    });
  };
  let still: number | undefined;
  const passNoneIn = (ms: number): void => {
    window.clearTimeout(still);
    still = window.setTimeout(() => pass(NONE_PASSED), ms);
  };
  // The one finger on the page: where the page rests, and where the last frames of the finger had it.
  let drag: { tops?: number[]; seen: Seen[] } | undefined;
  const dragged = (now: Seen): void => {
    if (!drag) return;
    const recent = drag.seen.filter(({ time }) => now.time - time <= FINGER_MS);
    drag.seen = [...(recent.length > 0 ? recent : drag.seen.slice(-1)), now];
    if (!drag.tops) {
      const places = layout();
      const tops = shelves.map((_, index) => shelfStop(places, index));
      drag.tops = places.over ? [restAt(places.over, places.lead, places.end), ...tops] : tops;
    }
    pass(passedBy(drag.tops, scrollY, speedOf(drag.seen, TOLD_MS)));
    passNoneIn(RESTING_MS);
  };
  const touched = ({ touches }: TouchEvent): void => {
    if (touches.length === 1 && snaps()) drag = { seen: [{ time: frameTime(), at: scrollY }] };
    else drag = undefined;
  };
  const letGo = ({ touches }: TouchEvent): void => {
    if (touches.length > 0) return;
    drag = undefined;
    if (passed !== NONE_PASSED) passNoneIn(RESTED_MS);
  };
  addEventListener('touchstart', touched, { passive: true });
  addEventListener('touchend', letGo, { passive: true });
  addEventListener('touchcancel', letGo, { passive: true });

  addEventListener(
    'scroll',
    () => {
      const now = { time: frameTime(), at: scrollY };
      seen = [...seen.slice(-1), now];
      dragged(now);
      heard('scroll');
      later(false);
    },
    { passive: true },
  );
  addEventListener('scrollend', () => heard('scrollend'));
  addEventListener('resize', () => later(true));
  finger.addEventListener('change', () => later(true));
  // This comes at every frame of a pinch.
  window.visualViewport?.addEventListener('resize', () => {
    if (enlargedNow() !== enlarged) later(true);
  });
  // The frame in which the page is to follow the focus (below), while one is to come.
  let following = 0;
  const unfollow = (): void => {
    cancelAnimationFrame(following);
    following = 0;
  };
  // A page that is left, or comes back from the browser's cache, has no move under way or to make.
  const forget = (): void => {
    drag = undefined;
    land();
    hold();
    unfollow();
    pages.reset(document.activeElement);
  };
  addEventListener('pagehide', forget);
  // The browser has jumped to what the address names. Where that is a shelf, the page is on it, also
  // where the next shares its stop.
  const jumped = (): void => {
    const index = shelves.findIndex((shelf) => `#${shelf.id}` === location.hash);
    const named = shelves[index];
    if (named) pages.jumped(index, jumpsTo(index, named));
  };
  // A link within the page, followed on the page.
  addEventListener('hashchange', () => {
    jumped();
    later(false);
  });
  // By now the page may have gone to the shelf its address names, and one the browser brings back
  // from its cache may be in a window of another size.
  addEventListener('pageshow', ({ persisted }) => {
    if (persisted) forget();
    // This comes after the images: what the visitor has done meanwhile stands.
    else if (pages.idle()) jumped();
    later(true);
  });

  // Where the wheel or a key finds the page, and on which shelf.
  const found = (): ReturnType<typeof pages.finds> => {
    const boxes = shelves.map((shelf) => shelf.getBoundingClientRect());
    return pages.finds(boxes, measure().view, { here: scrollY, end: pageEnd() });
  };
  // The up and down arrows go from shelf to shelf, and take the focus along.
  const stepByKey = (way: Way): void => {
    pages.drop();
    const { to, shelf } = keyStep(layout(), found(), way);
    goOn(to);
    if (shelf === undefined) return;
    pages.lead(shelf, scrollY);
    later(false);
    linkOf(cardOf(shelves[shelf]))?.focus({ preventScroll: true, focusVisible: true });
    // The page is on its way there, so there is nothing left to follow the focus for.
    unfollow();
  };
  // What has the focus and takes the other keys itself: a link or a button while any of it is in view,
  // or of the card that it is the link of, which has the ring round it. What the page does not carry
  // along, such as a link in the header, always is, and what has just taken the focus is about to be.
  const keyHolder = (): HTMLElement | undefined => {
    const focused = document.activeElement;
    if (!isControl(focused)) return undefined;
    const box = (focused.closest(CARD) ?? focused).getBoundingClientRect();
    const seen = following !== 0 || !askedFor(focused) || pages.shows(box, measure().view, scrollY);
    return seen ? focused : undefined;
  };
  // The left and right arrows go along the cards of a shelf, round both ends: from the one that has
  // the focus, or with nothing focused from the one that the shelf the page is on shows first. A deck
  // follows the focus (scripts/card-deck.ts). A page that a pinch has enlarged is moved about by them.
  const goAlong = (by: Way): boolean => {
    const own = keyHolder();
    if (!own && enlarged) return false;
    const from = own ? own.closest(CARD) : (cardOf(shelves[found().current]) ?? null);
    const cards = cardsOf(shelves.find((shelf) => shelf.contains(from)));
    const at = cards.findIndex((card) => card === from);
    if (at < 0 || cards.length < 2) return false;
    linkOf(cards[turnedFront(at, by, cards.length)])?.focus({ focusVisible: true });
    return true;
  };
  // Enter opens the card of the shelf the page is on, unless what has the focus takes the key.
  const openByKey = (event: KeyboardEvent): void => {
    const own = keyHolder();
    const { here, current } = found();
    const link = own ?? linkOf(cardOf(shelves[current]));
    // A page on its way is there at once: the cartridge then flies from where the page rests, and Back
    // finds it there (scripts/plug-in.ts).
    if (here !== scrollY && link?.closest(CARD) && !plugging()) {
      land();
      window.scrollTo({ top: here, behavior: 'instant' });
    }
    if (own || !link) return;
    event.preventDefault();
    link.click();
  };

  addEventListener('keydown', (event) => {
    const way = arrowStep(event);
    const held = plugging();
    // Taken as the wheel is: to act on where the page is paged, and on any page to drop while a
    // cartridge is on its way.
    if (way !== 0 && (paged() || held)) {
      event.preventDefault();
      if (!held && pages.takesPress(event.timeStamp, event.repeat)) stepByKey(way);
      return;
    }
    pages.drop(event.key);
    // The browser scrolls for it, from where the page is.
    if (pages.goesOn() === undefined) land();
    if (event.defaultPrevented) return;
    const by = arrowTurn(event);
    if (by !== 0 && (held || goAlong(by))) event.preventDefault();
    if (asksToOpen(event)) openByKey(event);
  });
  // The browser may scroll for a press too.
  addEventListener('pointerdown', () => pages.drop());

  addEventListener(
    'wheel',
    (event) => {
      const held = plugging();
      if (!takesWheel(event, paged(), held)) return;
      event.preventDefault();
      if (held) return;
      // When the event was made, not when it is dealt with: a busy page is not a hand at rest.
      const by = pages.wheel(event.timeStamp, event.deltaY);
      if (by !== 0) step(by);
    },
    { passive: false },
  );

  // Where the page rests to show `target`, which is in `area`. The page rests at `top` for that, and
  // on a page that is swiped the area may be taller than the room, with its end a stop as well.
  const showing = (target: Element, area: HTMLElement, top: number): number => {
    const { view } = measure();
    const foot = Math.round(place(area).top + area.offsetHeight - view.bottom);
    const to = Math.max(top, Math.min(pageEnd(), foot));
    const box = target.getBoundingClientRect();
    const thing = { top: box.top + scrollY, bottom: box.bottom + scrollY };
    return restThatShows(thing, view, { from: top, to });
  };
  // What the focus on `target` asks to have in view, and the place that shows it: on a paged page its
  // shelf, and otherwise the thing itself, as in what is over the shelves and in the footer.
  const askedFor = (target: Element) => {
    const index = shelves.findIndex((shelf) => shelf.contains(target));
    const shelf = shelves[index];
    if (shelf) {
      const stop = () => showing(target, shelf, shelfStop(layout(), index));
      return { seen: paged() ? shelf : target, stop, index };
    }
    if (over?.contains(target)) {
      const top = () => restAt(place(over), measure().lead, pageEnd());
      return { seen: target, stop: () => showing(target, over, top()) };
    }
    if (footer?.contains(target)) return { seen: target, stop: pageEnd };
    return undefined;
  };
  // `goesOn` is where the move under way was to go on to when `target` took the focus. On slow frames
  // it may have been taken for over since.
  const follow = (target: Element, goesOn: number | undefined): void => {
    if (!snaps()) return;
    const asked = askedFor(target);
    if (!asked) {
      // Such as a link in the header, or the skip link: in view wherever the page is. The browser's
      // own scroll to it may have ended the move all the same, so the page goes on to where that was
      // bound. What holds the shelves takes the focus when the skip link is followed, and the browser
      // jumps to its top. The page is taken there too: a jump during a smooth scroll can leave Chrome
      // short of its place, or still on the old way.
      if (goesOn === undefined) return;
      go(target.contains(holder) ? (pageStops(layout())[0] ?? 0) : goesOn);
      return;
    }
    const { seen, stop, index } = asked;
    const bound = pages.bound();
    // The browser's own scroll to what has the focus may have left the page between two stops, which
    // the snapping has yet to see to: what is in view there may not be in view at the stop.
    const astray = paged() && bound === undefined && !atStop(pageStops(layout()), scrollY);
    if (astray || !pages.sees(seen.getBoundingClientRect(), measure().view, scrollY)) go(stop());
    // The browser's own scroll to what has the focus has ended the move under way.
    else if (bound !== undefined) go(bound);
    if (index !== undefined) pages.lead(index, scrollY);
    later(false);
  };

  const followIn = (frames: number, target: Element, goesOn: number | undefined): void => {
    following = requestAnimationFrame(() => {
      following = 0;
      if (frames > 1) followIn(frames - 1, target, goesOn);
      else follow(target, goesOn);
    });
  };

  // Elements do not send their blur up to the window, so this is the window losing the focus.
  addEventListener('blur', () => pages.away(document.activeElement));

  // Only focus that shows. A press of the mouse or a finger on a link focuses it too, before the
  // click is made: moving then would slide the link from under the pointer. A browser scrolls to what
  // takes the focus after it has said so, which would end a scroll of ours begun at once: so the page
  // is asked at a frame after that (`followsIn`), for whatever took the focus last.
  document.addEventListener('focusin', ({ target }) => {
    if (pages.back(target)) return;
    if (!(target instanceof Element) || !target.matches(':focus-visible')) return;
    pages.drop();
    unfollow();
    followIn(pages.followsIn(), target, pages.goesOn());
  });

  // A card of a deck that came to the front for the focus has come to rest (scripts/card-deck.ts).
  document.addEventListener('deck:rest', ({ target }) => {
    if (target instanceof Element) follow(target, undefined);
  });

  lights.forEach((light, index) => {
    const shelf = lightShelves[index] ?? -1;
    light.addEventListener('click', (event) => {
      // A modified click is the browser's, such as to open the link in a new tab.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const target = shelves[shelf];
      if (!target) return;
      // Nor may the browser's own jump move the page then.
      if (plugging()) {
        event.preventDefault();
        return;
      }
      const to = jumpsTo(shelf, target);
      if (!paged()) {
        // Left to the browser's own jump.
        pages.lead(shelf, to);
        later(false);
        return;
      }
      event.preventDefault();
      go(to);
      pages.lead(shelf, scrollY);
      later(false);
      // The jump would have taken the focus and the reading position to the shelf. The move is
      // under way first, so that the focus is judged by where it ends.
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      // The page is on its way there, so there is nothing left to follow the focus for.
      unfollow();
    });
  });

  fit();
  // A frame on, so that the page's other scripts are listening for the first `shelfchange`.
  later(false);
}

const holder = document.querySelector('[data-shelves]');
if (holder) enhance(holder);
