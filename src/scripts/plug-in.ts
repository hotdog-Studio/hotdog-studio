// Takes the cartridge of an entry's page out of the slot before the page is left, and lets it in
// again where the browser shows the page as it was left, or where the page was not left after all.
// The decisions are in ../lib/plug-in.ts. It sets no style: it plays animations, and writes `data-`
// attributes for the stylesheet.
import {
  EJECT_MS,
  ejectKeyframes,
  isPlainClick,
  LEAVE_GIVE_UP_MS,
  LEAVE_PAUSE_MS,
  leavesForAnotherPage,
  PLUG_CLEAR_PX,
  STAY_MS,
} from '../lib/plug-in';

const bar = document.querySelector<HTMLElement>('[data-slot-bar]');
const cart = bar?.querySelector<HTMLElement>('[data-slot-cart]');
const content = document.querySelector<HTMLElement>('main[data-comes-in]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// The departure under way, if the page is on its way out. Each has its own, and a page shown again
// forgets it, so that the timers frozen with the page then do nothing.
let departure: object | undefined;
// The wait, after an address has been asked for, to see whether the page goes there.
let staying: number | undefined;
// Every animation this script has started, so that a page shown again can be rid of them.
const started = new Set<Animation>();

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

// What the script did to the page is undone: nothing of its own is left moving.
function takeBack(): void {
  window.clearTimeout(staying);
  staying = undefined;
  departure = undefined;
  for (const animation of started) animation.cancel();
  started.clear();
}

// A page that was not left after all. The cartridge is in the slot and the light on, with nothing
// played again: what the page holds does not come in a second time.
function putBack(): void {
  takeBack();
  if (!bar || !cart) return;
  bar.setAttribute('data-plugged', '');
  for (const animation of bar.getAnimations({ subtree: true })) animation.finish();
}

/** The light goes off and the cartridge comes out of the slot: the animation that takes it out. */
function eject(bar: HTMLElement, cart: HTMLElement): Animation {
  // A cartridge still on its way in is let in first: its way out is measured from the slot.
  for (const animation of cart.getAnimations()) animation.finish();
  bar.removeAttribute('data-plugged');
  const rise =
    cart.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + PLUG_CLEAR_PX;
  const out = cart.animate(ejectKeyframes(rise), {
    duration: EJECT_MS,
    easing: 'cubic-bezier(0.3, 0, 0.6, 1)',
    fill: 'forwards',
  });
  started.add(out);
  return out;
}

// The way in, played again as when the page loaded: the cartridge goes into the slot, the light
// comes on, and what the page holds comes in after them.
function comeInAgain(bar: HTMLElement): void {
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
  if (!(link instanceof HTMLAnchorElement)) return;
  if (departure) {
    event.preventDefault();
    return;
  }
  // The address has been asked for and the page is still here: the click is the browser's.
  if (staying !== undefined) return;
  if (!bar || !cart || !isPlainClick(event) || reducedMotion.matches) return;
  if (typeof Element.prototype.animate !== 'function') return;
  const { href, target } = link;
  const to = { href, target, download: link.hasAttribute('download') };
  if (!leavesForAnotherPage(to, location.href)) return;
  // The eject first: a browser that cannot play it throws here, and then follows the link itself.
  const out = eject(bar, cart);
  event.preventDefault();
  goTo(href, out.finished, LEAVE_PAUSE_MS, LEAVE_GIVE_UP_MS);
});

window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  takeBack();
  if (bar && cart) comeInAgain(bar);
});
