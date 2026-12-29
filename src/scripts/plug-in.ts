// Loads a cartridge. A click on a card sends its cartridge to the slot and the page is left; an
// entry's page takes its own out before it is left; and Back or Forward to a page with an empty slot
// brings the cartridge of the page left home to its card. What a list of cards is, this does not
// know: it reads `data-plug-stage`, `data-plug-card`, `data-plug-flyer` and `data-plug-carrier`,
// writes `data-` attributes for the stylesheet and tells the card with `plug:start` and `plug:end`.
// The decisions are in ../lib/plug-in.ts. It sets no style: it plays animations.
import {
  APPEAR_MS,
  appearKeyframes,
  canPlay,
  cardLinkingTo,
  CLICK_GIVE_UP_MS,
  EJECT_MS,
  ejectKeyframes,
  firstHalfKeyframes,
  FLY_HALF,
  FLY_MS,
  flightKeyframes,
  isPlainClick,
  keptScroll,
  LEAVE_GIVE_UP_MS,
  LEAVE_PAUSE_MS,
  leavesForAnotherPage,
  PLUG_CLEAR_PX,
  plugMove,
  STAY_MS,
  traversedFrom,
  withKeptScroll,
  withoutKeptScroll,
  type PlugMove,
} from '../lib/plug-in';

const bar = document.querySelector<HTMLElement>('[data-slot-bar]');
// The page's own cartridge, on the page of one entry.
const cart = bar?.querySelector<HTMLElement>('[data-slot-cart]');
const content = document.querySelector<HTMLElement>('main[data-comes-in]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// The departure under way, if the page is on its way out. Each has its own, and a page shown again
// forgets it, so that the timers frozen with the page then do nothing.
let departure: object | undefined;
// The wait, after an address has been asked for, to see whether the page goes there.
let staying: number | undefined;
// The frame that a flight waits for before it is measured.
let framing: number | undefined;
// Whether this script, and not the browser, restores the page's place: while a cartridge flies home.
let holding = false;
// Every animation this script has started, so that the page can be rid of them.
const started = new Set<Animation>();
// The carriers that stand in a card, and where each belongs.
const carried = new Map<Element, { parent: Node; next: ChildNode | null }>();

function play(
  element: Element,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation {
  const animation = element.animate(keyframes, options);
  started.add(animation);
  return animation;
}

// What a stylesheet drives by the scroll position, a shelf's size among it, follows a scroll a frame
// late in some browsers, and has not begun to before the page's first frame. Two frames on it is in
// step, and a flight can be measured.
function inStep(then: () => void): void {
  framing = requestAnimationFrame(() => {
    framing = requestAnimationFrame(then);
  });
}

/** Goes to `href` once: `pause` after `ready`, and `limit` from now at the latest. */
function goTo(href: string, ready: Promise<unknown>, pause: number, limit: number): void {
  const mine = {};
  departure = mine;
  // The departure is over once the address has been asked for, whether or not the page then goes.
  const go = (): void => {
    if (departure !== mine) return;
    departure = undefined;
    location.assign(href);
    staying = window.setTimeout(putBack, STAY_MS);
  };
  // Armed first, so that the link is followed whatever the wait for the animation comes to.
  window.setTimeout(go, limit);
  // Rejected when the animation is cancelled, which calls the departure off as well.
  ready.then(
    () => window.setTimeout(go, pause),
    () => {},
  );
}

/** The light goes off and the cartridge comes out of the slot: the animation that takes it out. */
function eject(bar: HTMLElement, cart: HTMLElement): Animation {
  // A cartridge still on its way in is let in first: its way out is measured from the slot.
  for (const animation of cart.getAnimations()) animation.finish();
  bar.removeAttribute('data-plugged');
  const rise =
    cart.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + PLUG_CLEAR_PX;
  return play(cart, ejectKeyframes(rise), {
    duration: EJECT_MS,
    easing: 'cubic-bezier(0.3, 0, 0.6, 1)',
    fill: 'forwards',
  });
}

// A card of a list, and what of it goes to the slot: a part of it, all of it, or the list's carrier,
// which stands in for one that stays where it is.
type Load = { card: HTMLElement; stage: Element | null; flyer: HTMLElement; carrier?: HTMLElement };

function load(card: HTMLElement): Load {
  const stage = card.closest('[data-plug-stage]');
  const carrier = stage?.querySelector<HTMLElement>('[data-plug-carrier]') ?? undefined;
  const flyer = carrier ?? card.querySelector<HTMLElement>('[data-plug-flyer]') ?? card;
  return { card, stage, flyer, ...(carrier && { carrier }) };
}

// Sets what the stylesheet draws a card in flight by, and tells the list, which then does what only
// it knows how to do: before anything is measured.
function mark({ card, stage, flyer, carrier }: Load, way: 'out' | 'back'): void {
  stage?.setAttribute('data-plugging', '');
  card.setAttribute('data-plug-active', '');
  if (carrier?.parentNode) {
    carried.set(carrier, { parent: carrier.parentNode, next: carrier.nextSibling });
    card.append(carrier);
  }
  flyer.setAttribute('data-plug-flying', way);
  if (way === 'back') bar?.setAttribute('data-returning', '');
  card.dispatchEvent(
    new CustomEvent('plug:start', { bubbles: true, detail: { arriving: way === 'back' } }),
  );
}

// Every attribute of a flight off, every carrier back in its place, and each card that had one told.
function unmark(): void {
  const cards = [...document.querySelectorAll('[data-plug-active]')];
  for (const name of ['data-plugging', 'data-plug-active', 'data-plug-flying', 'data-returning']) {
    for (const element of document.querySelectorAll(`[${name}]`)) element.removeAttribute(name);
  }
  for (const [carrier, { parent, next }] of carried) parent.insertBefore(carrier, next);
  carried.clear();
  for (const card of cards) card.dispatchEvent(new CustomEvent('plug:end', { bubbles: true }));
}

// Brought to rest and measured against the slot, which is all the way there is to know.
function measure(flyer: HTMLElement, slot: Element): PlugMove {
  for (const animation of flyer.getAnimations()) {
    // Not one that the scroll position drives: finished, it would leave a shelf small and faint.
    if (!started.has(animation) && animation.timeline === document.timeline) animation.finish();
  }
  const box = flyer.getBoundingClientRect();
  const band = flyer.querySelector('[data-cart-top]');
  const whole = band?.closest('.cart');
  const share =
    band && whole ? band.getBoundingClientRect().height / whole.getBoundingClientRect().height : 0;
  // How large it is drawn against how large it is laid out: its zoom, and its shelf's scale. Not by
  // offsetWidth, which counts whole pixels, and in WebKit is one out for a zoomed cartridge.
  const laid = Number.parseFloat(getComputedStyle(flyer).width);
  return plugMove(box, slot.getBoundingClientRect(), share, box.width / laid);
}

// Where the page is scrolled to, kept with its history entry: Back finds it there, also where the
// browser has to load the page again.
function keepPlace(): void {
  try {
    history.replaceState(withKeptScroll(history.state, scrollY), '');
  } catch {
    // A browser may refuse, after very many of them. The page then comes back where it puts it.
  }
}

// A place kept is good for one way home: where the visitor then goes on to is the browser's to know.
function forgetPlace(): void {
  if (keptScroll(history.state) === null) return;
  try {
    history.replaceState(withoutKeptScroll(history.state), '');
  } catch {
    // As above: the place stays in the entry, and the next click writes over it.
  }
}

// The history entry is the browser's to restore again, with no place of this script's in it. Only
// where the script holds it: a page left by a click on a card keeps the place for the way back.
function handBack(): void {
  if (!holding) return;
  holding = false;
  history.scrollRestoration = 'auto';
  forgetPlace();
}

/** A click on a card: its cartridge flies to just above the slot, and the page is left. */
function plugIn(bar: HTMLElement, slot: Element, card: HTMLElement, href: string): void {
  // Before the place is kept anew: handed back later, the entry would lose it.
  handBack();
  keepPlace();
  // A scroll still on its way would carry the card from under the flight.
  window.scrollTo({ top: scrollY, behavior: 'instant' });
  // The cartridge that is in comes out at the same time, and is gone before the other arrives.
  if (cart) eject(bar, cart);
  const going = load(card);
  mark(going, 'out');
  // A carrier was not there to be seen: it appears where it stands, while it flies.
  const [shown] = going.carrier?.children ?? [];
  if (shown) play(shown, appearKeyframes(), { duration: APPEAR_MS, easing: 'ease-out' });
  // Measured two frames on: a scroll that has just been stopped, or moved on to a stop that it snaps
  // to, need not be over in what the page says at once.
  const landed = new Promise<unknown>((land) => {
    inStep(() => {
      try {
        const keyframes = firstHalfKeyframes(measure(going.flyer, slot));
        const options = { duration: FLY_MS * FLY_HALF, fill: 'forwards' } as const;
        land(play(going.flyer, keyframes, options).finished);
      } catch {
        // The click has been taken, and there is no flight to wait for: the page is left at once.
        land(undefined);
      }
    });
  });
  goTo(href, landed, 0, CLICK_GIVE_UP_MS);
}

/** A cartridge comes home from the slot to its card. */
async function comeHome(slot: Element, card: HTMLElement): Promise<void> {
  const coming = load(card);
  mark(coming, 'back');
  const flight = play(coming.flyer, flightKeyframes(measure(coming.flyer, slot)), {
    duration: FLY_MS,
    direction: 'reverse',
    fill: 'both',
  });
  const played = [flight];
  try {
    await flight.finished;
    // What stood in for the card goes as it came.
    const [shown] = coming.carrier?.children ?? [];
    if (shown) {
      const going = play(shown, appearKeyframes().reverse(), {
        duration: APPEAR_MS,
        easing: 'ease-in',
        fill: 'forwards',
      });
      played.push(going);
      await going.finished;
    }
  } catch {
    // Cancelled: the page has been put back already.
    return;
  }
  for (const animation of played) {
    animation.cancel();
    started.delete(animation);
  }
  unmark();
}

// The card to give the cartridge of the page left back to, if Back or Forward brought the visitor
// here from such a page. A page with a cartridge of its own puts that in, and takes none back.
function cardToComeHomeTo(): HTMLElement | undefined {
  if (cart || reducedMotion.matches || !canPlay(Element.prototype)) return;
  const { navigation } = window as {
    navigation?: { activation?: Parameters<typeof traversedFrom>[0] };
  };
  const from = traversedFrom(navigation?.activation, location.href);
  if (!from) return;
  const cards = [...document.querySelectorAll<HTMLElement>('[data-plug-card]')].flatMap((card) => {
    const link = card.querySelector<HTMLAnchorElement>('a[href]');
    // Only one that is drawn: there is no way to one that is not.
    return link && card.getClientRects().length > 0 ? [{ href: link.href, card }] : [];
  });
  return cardLinkingTo(cards, from)?.card;
}

// A page loaded anew is first put where it was when its card was clicked, which the browser may not
// have done yet, and two frames pass, so that what the scroll position drives is in step before
// anything is measured. With no card to fly to, the browser's own place stands.
function arrive(): void {
  const slot = document.querySelector('[data-slot]');
  const card = cardToComeHomeTo();
  if (!bar || !slot || !card) {
    forgetPlace();
    return;
  }
  // Listened for now: the page may have loaded by the time the flight is over.
  const loaded = new Promise((done) => window.addEventListener('load', done, { once: true }));
  const kept = keptScroll(history.state);
  if (kept !== null) {
    // Chrome restores a place of its own once the page has loaded, not always the same one, and the
    // snapping then moves the page again: under a flight already measured, the card would jump.
    holding = true;
    history.scrollRestoration = 'manual';
    window.scrollTo({ top: kept, behavior: 'instant' });
  }
  inStep(() => {
    // Not if a click has sent a cartridge in the meantime.
    if (departure) return;
    // Two frames after both, the browser has had its turn to restore, and has been told not to. Also
    // after a flight that failed: the entry is handed back whatever became of it.
    void Promise.allSettled([comeHome(slot, card), loaded]).then(() =>
      requestAnimationFrame(() => requestAnimationFrame(handBack)),
    );
  });
}

// What the script did to the page is undone: nothing of its own is left moving or marked.
function takeBack(): void {
  window.clearTimeout(staying);
  staying = undefined;
  window.cancelAnimationFrame(framing ?? 0);
  departure = undefined;
  for (const animation of started) animation.cancel();
  started.clear();
  unmark();
  handBack();
  // The place that the click kept, too: the page is here, and the way home it was for is over.
  forgetPlace();
}

// A page that was not left after all. The cartridge is in the slot and the light on, with nothing
// played again: what the page holds does not come in a second time.
function putBack(): void {
  takeBack();
  if (!bar || !cart) return;
  bar.setAttribute('data-plugged', '');
  for (const animation of bar.getAnimations({ subtree: true })) animation.finish();
}

// The way in, played again as when the page loaded: the cartridge goes into the slot, the light
// comes on, and what the page holds comes in after them.
function comeInAgain(bar: HTMLElement): void {
  // Where the animations cannot be asked for, nothing has left the page either: it stays as it is.
  if (!canPlay(Element.prototype)) return;
  // Taken off and put back, with the styles read in between, an attribute starts its animations
  // afresh. getAnimations() reads them.
  bar.removeAttribute('data-plugged');
  content?.removeAttribute('data-comes-in');
  content?.getAnimations();
  bar.getAnimations();
  bar.setAttribute('data-plugged', '');
  content?.setAttribute('data-comes-in', '');
  for (const animation of bar.getAnimations({ subtree: true })) {
    // A light that was off would otherwise fade on at once, over its own wait.
    if ('transitionProperty' in animation) animation.finish();
    // The cartridge's way in hangs on no attribute.
    else {
      animation.cancel();
      animation.play();
    }
  }
}

// On the window, so that every other handler has had its say: a click that one of them cancelled is
// left alone.
window.addEventListener('click', (event) => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;
  const link = event.target.closest('a[href]');
  // The page is on its way out, and no link changes where to.
  if (departure) {
    if (link) event.preventDefault();
    return;
  }
  // The address has been asked for and the page is still here, or a cartridge is on its way home:
  // the click is the browser's.
  if (staying !== undefined || bar?.hasAttribute('data-returning')) return;
  // A click on a card is one anywhere in it but on a link of the card's that is not its own.
  const card = event.target.closest<HTMLElement>('[data-plug-card]');
  const own = card?.querySelector('a[href]');
  const onCard = card && own && (!link || link === own) ? card : undefined;
  const followed = onCard ? own : link;
  if (!bar || !(followed instanceof HTMLAnchorElement) || (!onCard && !cart)) return;
  if (!isPlainClick(event) || reducedMotion.matches || !canPlay(Element.prototype)) return;
  const { href, target } = followed;
  const to = { href, target, download: followed.hasAttribute('download') };
  if (!leavesForAnotherPage(to, location.href)) return;

  // The animation first: whatever should fail in it, the browser still has the click and follows the
  // link. A card's flight begins two frames on, with the click taken: should it fail there, plugIn
  // leaves the page at once.
  if (onCard) {
    const slot = document.querySelector('[data-slot]');
    if (!slot) return;
    plugIn(bar, slot, onCard, href);
    event.preventDefault();
  } else if (cart) {
    const out = eject(bar, cart);
    event.preventDefault();
    goTo(href, out.finished, LEAVE_PAUSE_MS, LEAVE_GIVE_UP_MS);
  }
});

// A page left while its cartridge is still on the way.
window.addEventListener('pagehide', handBack);

window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  takeBack();
  if (bar && cart) {
    comeInAgain(bar);
    return;
  }
  // Shown as it was left, it is an arrival like any other, and at once: a frame between would show
  // the card at home, then in the slot, then on its way there again.
  const slot = document.querySelector('[data-slot]');
  const card = cardToComeHomeTo();
  if (slot && card) void comeHome(slot, card);
});

// Once every script of the page has run, so that each list is listening.
document.addEventListener('DOMContentLoaded', arrive, { once: true });
