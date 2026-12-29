/*
 * A page of shelves. It marks the shelf the page is on, lights that shelf's light in the rail and
 * says so with a `shelfchange` event on the document. Where all of it fits (data-paged on <html>)
 * it also moves the page a shelf at a time for the wheel, the keyboard's focus and the rail. It
 * writes attributes and scrolls the window, and touches no `style`. The decisions are in
 * lib/shelves.ts, and this wires them to the page.
 */
import {
  currentShelf,
  fitsRoom,
  GIVE_UP_MS,
  isWhole,
  litLight,
  nextStop,
  pager,
  pageStops,
  SETTLE_MS,
  sharesStop,
  shelfStop,
  takesWheel,
  type Layout,
  type Place,
  type Way,
} from '../lib/shelves';

function enhance(holder: Element): void {
  const root = document.documentElement;
  const over = document.querySelector<HTMLElement>('[data-shelf-over]');
  const shelves = [...holder.querySelectorAll<HTMLElement>('[data-shelf]')];
  const [first] = shelves;
  if (!first) return;
  const lights = [...document.querySelectorAll<HTMLAnchorElement>('.shelf-rail a')];
  const lightShelves = lights.map((light) =>
    shelves.findIndex((shelf) => light.getAttribute('href') === `#${shelf.id}`),
  );

  // The lead and the bar are the page's scroll padding, which the stylesheet sets.
  const measure = () => {
    const style = getComputedStyle(root);
    const lead = parseFloat(style.scrollPaddingTop) || 0;
    const bar = parseFloat(style.scrollPaddingBottom) || 0;
    return { lead, view: { top: lead, bottom: innerHeight - bar } };
  };
  const place = (element: Element): Place => ({
    top: element.getBoundingClientRect().top + scrollY,
    margin: parseFloat(getComputedStyle(element).scrollMarginTop) || 0,
  });
  const layout = (): Layout => ({
    over: over ? place(over) : undefined,
    shelves: shelves.map(place),
    together: first.hasAttribute('data-shelf-under'),
    lead: measure().lead,
    end: Math.max(0, root.scrollHeight - innerHeight),
  });
  const paged = (): boolean => root.hasAttribute('data-paged');

  const fit = (): void => {
    const { view } = measure();
    const room = view.bottom - view.top;
    first.toggleAttribute(
      'data-shelf-under',
      over !== null &&
        sharesStop(place(over), first.getBoundingClientRect().bottom + scrollY, room),
    );
    // offsetHeight is the height as laid out, even of something drawn smaller as it goes.
    const heights = [...(over ? [over] : []), ...shelves].map((element) => element.offsetHeight);
    root.toggleAttribute('data-paged', fitsRoom(heights, room));
  };

  let at = -1;
  let whole = false;
  const settle = (): void => {
    const boxes = shelves.map((shelf) => shelf.getBoundingClientRect());
    const now = currentShelf(boxes, measure().view);
    if (now.index === at && now.whole === whole) return;
    at = now.index;
    whole = now.whole;
    const shelf = shelves[at];
    shelves.forEach((other) => other.toggleAttribute('data-shelf-current', other === shelf));
    const lit = litLight(lightShelves, at);
    lights.forEach((light, index) => {
      if (index === lit) light.setAttribute('aria-current', 'true');
      else light.removeAttribute('aria-current');
    });
    document.dispatchEvent(new CustomEvent('shelfchange', { detail: { shelf, whole } }));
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

  const pages = pager();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let release: number | undefined;
  const rested = (): void => {
    const way = pages.ended();
    if (way !== 0) step(way);
  };
  const restIn = (wait: number): void => {
    window.clearTimeout(release);
    release = window.setTimeout(rested, wait);
  };
  const go = (to: number): void => {
    // A move to where the page already is would scroll nothing, and so never be said to end.
    if (Math.abs(to - scrollY) < 1) return;
    pages.began();
    restIn(GIVE_UP_MS);
    window.scrollTo({ top: to, behavior: reduced.matches ? 'auto' : 'smooth' });
  };
  const step = (way: Way): void => {
    const to = nextStop(pageStops(layout()), Math.round(scrollY), way);
    if (to !== undefined) go(to);
  };

  addEventListener('scroll', () => later(false), { passive: true });
  addEventListener('scrollend', () => restIn(SETTLE_MS));
  addEventListener('resize', () => later(true));
  // By now the page may have gone to the shelf its address names, and one the browser brings back
  // from its cache may be in a window of another size.
  addEventListener('pageshow', () => later(true));

  addEventListener(
    'wheel',
    (event) => {
      if (!takesWheel(event, paged())) return;
      event.preventDefault();
      // When the event was made, not when it is dealt with: a busy page is not a hand at rest.
      const way = pages.wheel(event.timeStamp, event.deltaY);
      if (way !== 0) step(way);
    },
    { passive: false },
  );

  // Only focus that shows. A press of the mouse or a finger on a link focuses it too, before the
  // click is made: moving then would slide the link from under the pointer.
  document.addEventListener('focusin', ({ target }) => {
    if (!paged() || !(target instanceof Element) || !target.matches(':focus-visible')) return;
    const index = shelves.findIndex((shelf) => shelf.contains(target));
    const shelf = shelves[index];
    if (shelf && !isWhole(shelf.getBoundingClientRect(), measure().view)) {
      go(shelfStop(layout(), index));
    }
  });

  lights.forEach((light, index) => {
    const shelf = lightShelves[index] ?? -1;
    light.addEventListener('click', (event) => {
      // A modified click is the browser's, such as to open the link in a new tab.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (!paged() || shelf < 0) return;
      event.preventDefault();
      go(shelfStop(layout(), shelf));
    });
  });

  fit();
  // A frame on, so that the page's other scripts are listening for the first `shelfchange`.
  later(false);
}

const holder = document.querySelector('[data-shelves]');
if (holder) enhance(holder);
