import { describe, expect, it } from 'vitest';
import {
  APPEAR_MS,
  appearKeyframes,
  barePath,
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
  PLUG_FIT,
  PLUG_OUT_PX,
  plugMove,
  STAY_MS,
  traversedFrom,
  withKeptScroll,
  withoutKeptScroll,
  type Box,
} from '../../src/lib/plug-in';

const SITE = 'https://hotdog.studio';

const box = (left: number, top: number, width: number, height: number): Box => ({
  left,
  top,
  width,
  height,
});
const SLOT = box(540, 852, 200, 10);

// Each card, the share of its height that its band takes, how large it is drawn, and the way it goes.
const WAYS = [
  ['a card with a band', box(456, 132, 368, 371), 46 / 371, 1, 0.4565, 0, 497.3696, 158.3696],
  ['a card with no band', box(456, 132, 368, 371), 0, 1, 0.4565, 0, 496.3696, 157.3696],
  ['a card off to one side', box(64, 300, 336, 380), 46 / 380, 1, 0.5, 408, 339, 177],
  ['a zoomed card', box(511.2, 132, 257.6, 259.7), 46 / 371, 0.7, 0.6522, 0, 869.528, 226.2422],
  [
    'a card zoomed and to one side',
    box(64, 500, 244.72, 246.715),
    46 / 371,
    0.665,
    0.6865,
    682.1654,
    381.4354,
    238.1497,
  ],
] as const;

const shown = (value: number) => Math.round(value * 10_000) / 10_000;

describe('plugMove', () => {
  it.each(WAYS)('takes %s to the slot', (_what, card, band, drawn, scale, x, y, seat) => {
    const move = plugMove(card, SLOT, band, drawn);
    expect([move.scale, move.x, move.y, move.seat].map(shown)).toEqual([scale, x, y, seat]);
  });

  it('takes a card as drawn at its own size unless told otherwise', () => {
    const card = box(456, 132, 368, 371);
    expect(plugMove(card, SLOT, 46 / 371)).toEqual(plugMove(card, SLOT, 46 / 371, 1));
  });

  it('goes to the left for a slot to the left of the card', () => {
    expect(plugMove(box(900, 132, 368, 371), SLOT, 0).x).toBe(-444);
  });

  it.each(WAYS)(
    'holds %s clear of the slot, then leaves its top out',
    (_what, card, band, drawn) => {
      const { y, seat, scale } = plugMove(card, SLOT, band, drawn);
      const foot = card.top + card.height;
      expect(foot + (y - seat) * drawn).toBeCloseTo(SLOT.top - PLUG_CLEAR_PX);
      const showing = band > 0 ? card.height * scale * band : PLUG_OUT_PX;
      expect(foot + y * drawn - card.height * scale).toBeCloseTo(SLOT.top - showing);
    },
  );
});

const MOVE = { x: 408, y: 339, seat: 177, scale: 0.5 };
const LIFTING = 'cubic-bezier(0.3, 0, 0.3, 1)';
const CROSSING = 'cubic-bezier(0.5, 0, 0.25, 1)';

describe('the keyframes', () => {
  it('flies a card up, across to above the slot and down into it', () => {
    expect(flightKeyframes(MOVE)).toStrictEqual([
      { transform: 'none', easing: LIFTING },
      { offset: 0.2, transform: 'translateY(-12px)', easing: CROSSING },
      {
        offset: 0.76,
        transform: 'translate(408px, 162px) scale(0.5)',
        easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)',
      },
      { transform: 'translate(408px, 339px) scale(0.5)' },
    ]);
  });

  it('plays the flight as far as above the slot for a click, with nothing left to ease into', () => {
    expect(firstHalfKeyframes(MOVE)).toStrictEqual([
      { offset: 0, transform: 'none', easing: LIFTING },
      { offset: 0.2 / FLY_HALF, transform: 'translateY(-12px)', easing: CROSSING },
      { offset: 1, transform: 'translate(408px, 162px) scale(0.5)' },
    ]);
  });

  it('brings a cartridge up out of the slot and fades it away', () => {
    expect(ejectKeyframes(148)).toStrictEqual([
      { transform: 'none', opacity: 1 },
      { offset: 0.7, transform: 'translateY(-148px)', opacity: 1 },
      { transform: 'translateY(-160px)', opacity: 0 },
    ]);
  });

  // With large text a cartridge that has barely started in is further above the bar than the gap
  // it is to end with.
  it('still gives a length for a cartridge already further out than it has to come', () => {
    expect(ejectKeyframes(-2.5).map((frame) => frame['transform'])).toEqual([
      'none',
      'translateY(2.5px)',
      'translateY(-9.5px)',
    ]);
  });

  it('lets a cartridge that was not there appear', () => {
    expect(appearKeyframes()).toStrictEqual([
      { opacity: 0, transform: 'scale(0.7)' },
      { opacity: 1, transform: 'none' },
    ]);
  });
});

describe('canPlay', () => {
  const full = { animate: () => {}, getAnimations: () => [] };

  it('is true of an element that can start an animation and say which it has', () => {
    expect(canPlay(full)).toBe(true);
  });

  // A browser with one and not the other would have the click taken from it and then throw.
  it.each(['animate', 'getAnimations'])('is false without %s', (missing) => {
    expect(canPlay({ ...full, [missing]: undefined })).toBe(false);
  });
});

describe('isPlainClick', () => {
  const plain = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

  it('takes the main button with no key held', () => {
    expect(isPlainClick(plain)).toBe(true);
  });

  it.each([
    ['the middle button', { button: 1 }],
    ['the other button', { button: 2 }],
    ['the Meta key held', { metaKey: true }],
    ['Control held', { ctrlKey: true }],
    ['Shift held', { shiftKey: true }],
    ['Alt held', { altKey: true }],
  ])('leaves a click with %s', (_what, change) => {
    expect(isPlainClick({ ...plain, ...change })).toBe(false);
  });
});

describe('barePath', () => {
  it.each([
    [SITE, '/'],
    [`${SITE}/`, '/'],
    [`${SITE}//`, '/'],
    [`${SITE}/?from=a#main`, '/'],
    [`${SITE}/products`, '/products'],
    [`${SITE}/products/`, '/products'],
    [`${SITE}/photos/spain/?x=1#0a1b2c3d4e`, '/photos/spain'],
  ])('reads %s as %s', (url, path) => {
    expect(barePath(url)).toBe(path);
  });

  it('reads a URL, and an address relative to a base', () => {
    expect([
      barePath(new URL('/about/', SITE)),
      barePath('../wales/', `${SITE}/photos/spain/`),
      barePath('#main', new URL('/about/', SITE)),
    ]).toEqual(['/about', '/photos/wales', '/about']);
  });
});

describe('leavesForAnotherPage', () => {
  const here = `${SITE}/photos/spain/`;
  const link = (href: string, change: { target?: string; download?: boolean } = {}) => ({
    href,
    target: '',
    download: false,
    ...change,
  });

  it.each([
    ['the home page', `${SITE}/`],
    ['the list above this page', `${SITE}/photos/`],
    ['another page, with no slash at its end', `${SITE}/products/aim`],
    ['a part of another page', `${SITE}/photos/wales#0a1b2c3d4e`],
    ['another page, asked with a query', `${SITE}/about?from=here`],
    ['another page, given from the root', '/about/'],
    ['a page under a folder with a dot in its name', `${SITE}/v1.2/notes`],
  ])('leaves for %s', (_what, href) => {
    expect(leavesForAnotherPage(link(href), here)).toBe(true);
  });

  it('leaves through a link that names this window', () => {
    expect(leavesForAnotherPage(link(`${SITE}/about`, { target: '_self' }), here)).toBe(true);
  });

  it.each([
    ['opens in a new window', { target: '_blank' }],
    ['opens in a window of some name', { target: 'viewer' }],
    ['downloads', { download: true }],
  ])('stays for a link that %s', (_what, change) => {
    expect(leavesForAnotherPage(link(`${SITE}/about`, change), here)).toBe(false);
  });

  it.each([
    ['another site', 'https://github.com/about'],
    ['this site by another scheme', 'http://hotdog.studio/about'],
    ['an e-mail address', 'mailto:someone@example.com'],
    ['an address that cannot be read', 'http://['],
    ['this page', `${SITE}/photos/spain/`],
    ['this page with no slash at its end', `${SITE}/photos/spain`],
    ['a part of this page', `${SITE}/photos/spain#0a1b2c3d4e`],
    ['this page asked with a query', `${SITE}/photos/spain/?x=1`],
    ['a fragment alone', '#main'],
    ['a document', `${SITE}/cv.pdf`],
    ['a picture', `${SITE}/photos/spain/0a1b2c3d4e-1600.AVIF`],
    ['a feed, asked with a query', `${SITE}/rss.xml?full`],
  ])('stays for %s', (_what, href) => {
    expect(leavesForAnotherPage(link(href), here)).toBe(false);
  });

  it('knows the home page by its one path', () => {
    expect([
      leavesForAnotherPage(link(`${SITE}/#latest`), SITE),
      leavesForAnotherPage(link(`${SITE}/about`), `${SITE}/?x=1#latest`),
    ]).toEqual([false, true]);
  });
});

describe('traversedFrom', () => {
  const here = `${SITE}/photos/`;
  const traversal = (url: string | null) => ({ navigationType: 'traverse', from: { url } });

  it('gives the page that Back or Forward came from, fragment and all', () => {
    expect(traversedFrom(traversal(`${SITE}/photos/spain/#0a1b2c3d4e`), here)?.href).toBe(
      `${SITE}/photos/spain/#0a1b2c3d4e`,
    );
  });

  it.each([
    ['a browser that says nothing', undefined],
    ['nothing to say', null],
    ['a link followed', { navigationType: 'push', from: { url: `${SITE}/about` } }],
    ['a page replaced', { navigationType: 'replace', from: { url: `${SITE}/about` } }],
    ['a page loaded again', { navigationType: 'reload', from: { url: `${SITE}/about` } }],
    ['no page left', { navigationType: 'traverse', from: null }],
    ['a page with no address', traversal(null)],
    ['an empty address', traversal('')],
    ['an address that cannot be read', traversal('http://[')],
    ['this same page', traversal(`${SITE}/photos/`)],
    ['this same page with no slash', traversal(`${SITE}/photos`)],
    ['another part of this page', traversal(`${SITE}/photos/?x=1#top`)],
  ])('gives nothing for %s', (_what, activation) => {
    expect(traversedFrom(activation, here)).toBeNull();
  });
});

describe('cardLinkingTo', () => {
  const spain = { href: `${SITE}/photos/spain#aaaaaaaaaa` };
  const wales = { href: `${SITE}/photos/wales/#bbbbbbbbbb` };
  const spainAgain = { href: `${SITE}/photos/spain#cccccccccc` };
  const cards = [spain, wales, spainAgain];
  const left = (path: string) => new URL(path, SITE);

  it.each([
    ['its fragment', '/photos/spain/#cccccccccc', spainAgain],
    ['the first of two, when neither has its fragment', '/photos/spain/#dddddddddd', spain],
    ['the first of two, for a page left with no fragment', '/photos/spain/', spain],
    ['its path alone', '/photos/wales', wales],
  ])('finds the card by %s', (_how, path, card) => {
    expect(cardLinkingTo(cards, left(path))).toBe(card);
  });

  it('takes a card that links to the page itself before one that links to a part of it', () => {
    const whole = { href: `${SITE}/photos/spain` };
    expect(cardLinkingTo([spain, whole], left('/photos/spain/'))).toBe(whole);
  });

  it('reads a link given from the root, and passes over one it cannot read', () => {
    const unread = { href: 'http://[' };
    const rooted = { href: '/photos/wales/' };
    expect(cardLinkingTo([unread, rooted], left('/photos/wales'))).toBe(rooted);
  });

  // A home page's cards may lead elsewhere, and another site's root has this site's home page's path.
  it('passes over a card that links to the same path of another site', () => {
    const elsewhere = { href: 'https://example.com/' };
    expect(cardLinkingTo([elsewhere], left('/'))).toBeUndefined();
    const home = { href: `${SITE}/` };
    expect(cardLinkingTo([elsewhere, home], left('/'))).toBe(home);
  });

  it.each([
    ['no card links to the page left', cards, '/about'],
    ['only the fragment is the same', cards, '/photos/italy#aaaaaaaaaa'],
    ['there are no cards', [], '/photos/spain'],
  ])('finds nothing when %s', (_why, list, path) => {
    expect(cardLinkingTo(list, left(path))).toBeUndefined();
  });
});

describe('the place kept with a history entry', () => {
  it.each([0, 1234.5])('is read back as it was: %d', (scrollY) => {
    expect(keptScroll(withKeptScroll(null, scrollY))).toBe(scrollY);
  });

  it.each([
    ['there is no state', null],
    ['there is nothing at all', undefined],
    ['the state is a number', 42],
    ['the state is a text', 'plugScroll'],
    ["the state is another script's", { photo: 3 }],
    ['the place is a text', { plugScroll: '120' }],
    ['the place is not a number', { plugScroll: Number.NaN }],
    ['the place is without end', { plugScroll: Number.POSITIVE_INFINITY }],
  ])('is null when %s', (_why, state) => {
    expect(keptScroll(state)).toBeNull();
  });

  it.each([
    ['the place was all it held', { plugScroll: 4 }],
    ['there is no state', null],
    ['the state is a number', 42],
  ])('leaves nothing behind when %s', (_why, state) => {
    expect(withoutKeptScroll(state)).toBeNull();
  });

  it('is taken out of what the state held, which is itself left alone', () => {
    const state = { photo: 3, plugScroll: 4 };
    expect(withoutKeptScroll(state)).toEqual({ photo: 3 });
    expect(state).toEqual({ photo: 3, plugScroll: 4 });
  });

  it('is added to what the state held, which is itself left alone', () => {
    const state = { photo: 3, plugScroll: 10 };
    expect(withKeptScroll(state, 250)).toStrictEqual({ photo: 3, plugScroll: 250 });
    expect(state).toStrictEqual({ photo: 3, plugScroll: 10 });
  });

  it.each([null, undefined, 42, 'here', true])('takes the whole of a state that is %o', (state) => {
    expect(withKeptScroll(state, 250)).toStrictEqual({ plugScroll: 250 });
  });
});

describe('the figures', () => {
  it('flies, ejects, appears and gives up in these times', () => {
    expect([FLY_MS, FLY_HALF, EJECT_MS, APPEAR_MS]).toEqual([780, 0.76, 340, 180]);
    expect([CLICK_GIVE_UP_MS, LEAVE_GIVE_UP_MS, LEAVE_PAUSE_MS]).toEqual([2500, 1200, 60]);
  });

  it('gives a page still here 5 seconds after its address was asked for up as going nowhere', () => {
    expect(STAY_MS).toBe(5000);
  });

  it('fills 0.84 of the slot, leaves 22 pixels of a bare card out, and waits 10 clear of it', () => {
    expect([PLUG_FIT, PLUG_OUT_PX, PLUG_CLEAR_PX]).toEqual([0.84, 22, 10]);
  });
});
