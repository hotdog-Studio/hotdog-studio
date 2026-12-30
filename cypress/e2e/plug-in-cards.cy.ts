// A cartridge sent from a card to the slot, and the same cartridge coming home by Back. The flights
// are held as they start (flightActions.holdTheFlights) and moved where each test looks at them; the
// page's timers are the test's, so that no page is left, and no deck turns, until it says.
import * as chromeActions from '../actions/chrome';
import * as clockActions from '../actions/clock';
import * as deckActions from '../actions/deck';
import * as fingerActions from '../actions/finger';
import * as flightActions from '../actions/flight';
import * as plugInActions from '../actions/plug-in';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
import * as slotBarActions from '../actions/slot-bar';
import * as deckPage from '../pages/deck';
import * as flightPage from '../pages/flight';
import * as homePage from '../pages/home';
import * as listPage from '../pages/list-shelves';
import * as plugInPage from '../pages/plug-in';
import * as servedPage from '../pages/served';
import * as shelvesPage from '../pages/shelves';
import * as sitePage from '../pages/site';
import * as slotBarPage from '../pages/slot-bar';

const PROJECTS = 'Built and shipped';
const APP = 'Fixture app';
const PRIVATE = 'Fixture private project';
const APP_PAGE = '/projects/fixture-app';
const PRIVATE_PAGE = '/projects/fixture-private';
const STUDY_PAGE = '/side-quests/fixture-public';
const SCRIPT_PAGE = '/side-quests/fixture-script';

// The first half of a flight, which a click plays, and the whole of one, which Back plays.
const HALF = { of: 'flyer', frames: 3, duration: 592.8, direction: 'normal' };
const WHOLE = { of: 'flyer', frames: 4, duration: 780, direction: 'reverse' };
const APPEARS = { of: 'carrier', frames: 2, duration: 180, direction: 'normal' };
const COMES_OUT = { of: 'own cartridge', frames: 3, duration: 340, direction: 'normal' };

type From = {
  /** The page the card is on. */
  page: string;
  /** Where the card's link leads. */
  href: string;
  /** The list that says it is plugging. */
  stage: string;
};

/** A page with the card to be clicked, its flights to be held. */
function open(page: string): void {
  clockActions.takeClock();
  flightActions.holdTheFlights();
  siteActions.visit(page);
}

const marked = ({ stage, href }: Omit<From, 'page'> & { page?: string }, way: 'out' | 'back') => ({
  stages: [stage],
  cards: [href],
  flying: [way],
  returning: way === 'back',
});

/** At the end of the half flight the cartridge waits just above the slot, where the next one starts. */
function waitsAboveTheSlot(): void {
  // It starts a moment after the click.
  flightPage.plays().should('deep.include', HALF);
  flightActions.holdFlightsAt(1);
  flightPage.overTheSlot().should(({ above, off, wide }) => {
    expect(above, 'from its foot to the slot').to.be.closeTo(10, 1);
    expect(off, 'from the middle of the slot').to.be.closeTo(0, 1);
    expect(wide, 'of the slot’s width').to.be.closeTo(0.84, 0.005);
  });
  flightPage.uncovered().should('deep.equal', [true, true, true]);
  flightPage.roundedCuts().should('deep.equal', []);
}

/** The flight ends, the page is left, and the next page's slot holds what flew. */
function landsInTheSlot(href: string): void {
  flightPage.flying().then(({ title, hue }) => {
    flightActions.finishFlights();
    clockActions.passTime(1);
    sitePage.address().should('eq', href);
    slotBarPage.inTheSlot().should((inSlot) => {
      expect([inSlot.title, inSlot.hue]).to.deep.equal([title, hue]);
    });
  });
}

describe('A click on a card', () => {
  for (const [what, from, click] of [
    [
      'the front cartridge of the projects’ deck',
      { page: '/#built-and-shipped', href: PRIVATE_PAGE, stage: 'built-and-shipped' },
      flightActions.clickCard,
    ],
    [
      'the front cartridge of the side quests’ pile',
      { page: '/#side-quests', href: STUDY_PAGE, stage: 'side-quests' },
      flightActions.clickCard,
    ],
    [
      'the text of a shelf of the projects',
      { page: '/projects', href: APP_PAGE, stage: 'cart-shelves' },
      flightActions.clickShelfText,
    ],
    [
      'the text of a shelf of the side quests',
      { page: '/side-quests', href: SCRIPT_PAGE, stage: 'cart-shelves' },
      flightActions.clickShelfText,
    ],
    [
      'the text of a shelf of the albums',
      { page: '/photos', href: '/photos/album-older', stage: 'cart-shelves' },
      flightActions.clickShelfText,
    ],
  ] as const) {
    it(`sends ${what} to just above the slot, and opens its page`, () => {
      open(from.page);
      flightPage.position().then(({ width }) => {
        click(from.href);
        flightPage.marks().should('deep.equal', marked(from, 'out'));
        flightPage.plays().should('deep.equal', [HALF]);
        waitsAboveTheSlot();
        // Nothing of a flight makes the page wider, which a phone would let be dragged sideways.
        flightPage.position().its('width').should('eq', width);
        landsInTheSlot(from.href);
      });
    });
  }

  it('sends a card that was not in front, once it is', () => {
    open('/#built-and-shipped');
    deckActions.clickCardBehind(PROJECTS, APP);
    deckPage.faces(PROJECTS).should('deep.equal', ['A', 'B']);
    flightActions.clickCard(APP_PAGE);
    flightPage
      .marks()
      .should('deep.equal', marked({ stage: 'built-and-shipped', href: APP_PAGE }, 'out'));
    waitsAboveTheSlot();
    landsInTheSlot(APP_PAGE);
  });

  // Its shelf is drawn smaller as it comes in: the flight is measured by what the eye sees. At this
  // size the second shelf is, at the first stop, still coming up from under the bar.
  it('sends a cartridge from a shelf that is only partly in view', () => {
    const [name, href] = ['Fixture sanitized study', '/side-quests/fixture-sanitized'];
    siteActions.resizeTo(1280, 880);
    open('/side-quests');
    listPage.wholeShelf(name).should('eq', false);
    if (listPage.inChrome()) listPage.stageScale(name).should('be.lessThan', 1);
    flightActions.clickCardWhereItIs(href);
    waitsAboveTheSlot();
    landsInTheSlot(href);
  });

  it('stops a page that is still scrolling, so that the slot stays where the flight ends', () => {
    open('/');
    flightActions.followCardWhileScrolling(PRIVATE_PAGE);
    waitsAboveTheSlot();
  });

  it('stops a page that glides on for a wheel turned fast', () => {
    open('/side-quests');
    shelvesActions.turnFastAndAsThePageGlides(
      10,
      'click',
      flightPage.cardLink('/side-quests/fixture-private'),
    );
    siteActions.letThePageComeToRest();
    shelvesPage.root().should('not.have.attr', 'data-gliding');
    waitsAboveTheSlot();
  });

  // On a page that snaps to no stop, so that nothing brings it back to where it was.
  it('is measured where the page comes to rest, also when it moves on after the click', () => {
    open(APP_PAGE);
    slotBarActions.finishWayIn();
    flightActions.followCardAsThePageMovesOn(PRIVATE_PAGE, -40);
    waitsAboveTheSlot();
    landsInTheSlot(PRIVATE_PAGE);
  });

  it('from the foot of a page takes that page’s own cartridge out while the other flies', () => {
    open(APP_PAGE);
    slotBarActions.finishWayIn();
    flightActions.clickCard(PRIVATE_PAGE);
    slotBarPage.plugged().should('eq', false);
    flightPage
      .marks()
      .should('deep.equal', marked({ stage: 'more-projects-heading', href: PRIVATE_PAGE }, 'out'));
    flightPage.plays().should('deep.equal', [COMES_OUT, HALF]);
    waitsAboveTheSlot();
    landsInTheSlot(PRIVATE_PAGE);
  });

  it('on a polaroid leaves it where it is, straight, and sends its album’s cartridge', () => {
    open('/#latest-photos');
    // Firefox jumps to the shelf a moment after the page has loaded.
    shelvesPage.offStop('latest-photos').should('be.closeTo', 0, 1);
    siteActions.letThePageComeToRest();
    homePage.latestThumbnailHrefs().then(([, second = '']) => {
      flightPage.pose(second).then((before) => {
        flightActions.clickCardWhereItIs(second);
        flightPage
          .marks()
          .should('deep.equal', marked({ stage: 'latest-photos', href: second }, 'out'));
        flightPage.pose(second).should(({ rotate, scale, x, y }) => {
          expect([rotate, scale]).to.deep.equal(['0deg', '1']);
          expect(x).to.be.closeTo(before.x, 1);
          expect(y).to.be.closeTo(before.y, 1);
        });
        flightPage.carrierIsInACard().should('eq', true);
        flightPage.plays().should('deep.equal', [APPEARS, HALF]);
        flightPage.flying().its('title').should('eq', 'Fixture newer album');
        waitsAboveTheSlot();
        landsInTheSlot(second);
      });
    });
  });

  it('swallows a second click on a card that is on its way', () => {
    open('/#built-and-shipped');
    flightActions.clickCard(PRIVATE_PAGE);
    plugInActions.watchNextClick();
    flightActions.clickCardWhereItIs(PRIVATE_PAGE);
    plugInPage.lastClickWasLeftToTheBrowser().should('eq', false);
    flightPage.plays().should('deep.equal', [HALF]);
    landsInTheSlot(PRIVATE_PAGE);
  });

  // A flight held where it starts never ends.
  it('leaves for the entry when its time is up, whatever became of the flight', () => {
    open('/#built-and-shipped');
    plugInActions.watchForLeaving();
    flightActions.clickCard(PRIVATE_PAGE);
    clockActions.passTime(2499);
    plugInPage.leavingBegan().should('eq', false);
    clockActions.passTime(1);
    plugInPage.leavingBegan().should('eq', true);
    sitePage.address().should('eq', PRIVATE_PAGE);
  });

  it('puts a list that is still here 5 seconds after asking for an entry back as it was', () => {
    const from = { href: SCRIPT_PAGE, stage: 'cart-shelves' };
    open('/side-quests');
    flightActions.clickCardThatGoesNowhere(SCRIPT_PAGE);
    flightPage.plays().should('deep.equal', [HALF]);
    flightActions.finishFlights();
    clockActions.passTime(1);
    sitePage.address().should('eq', `${SCRIPT_PAGE}#main`);
    // The wait began with the first millisecond of the clock: this stops one short of its end.
    clockActions.passTime(4998);
    flightPage.marks().should('deep.equal', marked(from, 'out'));
    clockActions.passTime(1);
    flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
    flightPage.playing().should('eq', 0);
  });

  it('leaves at once where the flight cannot be started after all', () => {
    open('/#built-and-shipped');
    plugInActions.breakAnimate();
    flightActions.clickCard(PRIVATE_PAGE);
    plugInActions.letFramesPass();
    clockActions.passTime(1);
    sitePage.address().should('eq', PRIVATE_PAGE);
  });

  it('leaves a card and a link to a browser that cannot say which animations an element has', () => {
    open(APP_PAGE);
    slotBarActions.finishWayIn();
    plugInActions.forgetGetAnimations();
    for (const follow of [
      () => flightActions.clickCard(PRIVATE_PAGE),
      () => siteActions.followNavLink('Photos'),
    ]) {
      plugInActions.watchNextClick();
      follow();
      plugInPage.lastClickWasLeftToTheBrowser().should('eq', true);
    }
    flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
    flightPage.plays().should('deep.equal', []);
    slotBarPage.plugged().should('eq', true);
  });

  it('leaves a click with Control held to the browser', () => {
    open('/#built-and-shipped');
    plugInActions.watchNextClick();
    flightActions.clickCardWithControl(PRIVATE_PAGE);
    plugInPage.lastClickWasLeftToTheBrowser().should('eq', true);
    flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
  });

  // Only Chrome can be asked for reduced motion.
  describe('with reduced motion wanted', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('is a click on a link, and nothing flies', () => {
      chromeActions.showIn('light');
      open('/#built-and-shipped');
      // The page asks for the entry and stays, so that it can be asked what it played.
      flightActions.clickCardThatGoesNowhere(PRIVATE_PAGE);
      sitePage.address().should('eq', `${PRIVATE_PAGE}#main`);
      shelvesActions.letFramesPass();
      flightPage.plays().should('deep.equal', []);
      flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
    });
  });

  it('holds the deck and the page still while its cartridge is on its way', () => {
    open('/#built-and-shipped');
    flightActions.clickCard(PRIVATE_PAGE);
    shelvesActions.watchMoves();
    flightPage.position().then(({ scrollY }) => {
      deckActions.pressArrow(deckPage.link(PROJECTS, PRIVATE), 'ArrowRight');
      deckActions.focusCard(PROJECTS, APP);
      deckActions.tapCard(PROJECTS, APP);
      clockActions.passTime(900);
      deckPage.positions(PROJECTS).should('deep.equal', ['0', '1']);
      shelvesActions.notch(1, 1000);
      shelvesActions.tellKey('ArrowDown');
      deckPage.keyWasLeftToTheBrowser().should('eq', false);
      flightActions.activateLight('side-quests');
      shelvesPage.wheelsTaken().should('eq', 1);
      shelvesPage.movesAsked().should('eq', 0);
      flightPage.position().its('scrollY').should('eq', scrollY);
    });
  });

  it('is put back on a page shown again from the back-forward cache, and can be made again', () => {
    open('/#latest-photos');
    homePage.latestThumbnailHrefs().then(([first = '']) => {
      flightActions.clickCard(first);
      // The carrier's appearing and the flight, which the page is then shown again in the middle of.
      flightPage.playCount().should('eq', 2);
      plugInActions.showAgain();
      flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
      flightPage.carrierIsInACard().should('eq', false);
      flightPage.playing().should('eq', 0);
      // The place that the click kept has gone with it: the page may be scrolled elsewhere now.
      flightPage.historyState().should('not.exist');
      // The give-up time of the flight that was called off comes and goes.
      clockActions.passTime(2500);
      sitePage.address().should('eq', '/#latest-photos');
      flightActions.clickCard(first);
      flightPage.plays().should('have.length', 4);
      flightPage.marks().its('flying').should('deep.equal', ['out']);
      flightPage.historyState().should('exist');
    });
  });
});

/** The flight of the card just clicked ends, and the entry's page loads. */
function opensTheEntry(href: string): void {
  flightPage.plays().should('deep.include', HALF);
  flightActions.finishFlights();
  clockActions.passTime(1);
  sitePage.address().should('eq', href);
  slotBarActions.finishWayIn();
}

/**
 * Clicks a card, lets the flight end and the entry's page load, and goes Back. Where the browser says
 * which page the visitor came back from, `flew` is run on the page arrived at; elsewhere nothing has
 * flown and nothing is marked.
 */
function goThereAndBack(
  from: From,
  click: (href: string) => void,
  flew: (kept: number) => void,
): void {
  click(from.href);
  flightPage.position().then(({ scrollY }) => {
    opensTheEntry(from.href);
    flightActions.goBack();
    sitePage.address().should('eq', from.page);
    flightPage.tellsTraversals().then((tells) => {
      if (tells) {
        flightPage.playCount().should('eq', 1);
        flew(scrollY);
      } else {
        flightPage.playCount().should('eq', 0);
        flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
      }
    });
  });
}

/** The cartridge starts in the slot, comes all the way home, and leaves nothing behind. */
function comesHome(from: From, kept: number): void {
  flightPage.marks().should('deep.equal', marked(from, 'back'));
  flightPage.plays().should('deep.equal', [WHOLE]);
  // The page keeps its own place: a browser that restored another one would move the card.
  flightPage.scrollRestoration().should('eq', 'manual');
  flightPage.overTheSlot().should(({ off, wide }) => {
    expect(off, 'from the middle of the slot').to.be.closeTo(0, 1);
    expect(wide, 'of the slot’s width').to.be.closeTo(0.84, 0.005);
  });
  flightPage.lightFade().should('deep.equal', { name: 'slot-bar-light-out', duration: '0.14s' });
  flightPage.position().then((atTheStart) => {
    // Where the page was when the card was clicked.
    expect(atTheStart.scrollY).to.be.closeTo(kept, 1);
    flightActions.holdFlightsAt(0.5);
    flightPage.position().should('deep.equal', atTheStart);
    flightActions.finishFlights();
    flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
    flightPage.playing().should('eq', 0);
    // The entry is the browser's again, and the place was good for this once.
    flightPage.scrollRestoration().should('eq', 'auto');
    flightPage.historyState().should('not.exist');
    // Neither did the flight make the page wider than it is without one.
    flightPage.position().its('width').should('eq', atTheStart.width);
  });
  // A stage that follows the scroll position may be a hair short of its full size.
  flightPage.stage(from.href).should(({ scale, opacity }) => {
    expect(scale, 'the size of the stage').to.be.closeTo(1, 0.01);
    expect(opacity, 'its strength').to.be.closeTo(1, 0.01);
  });
}

describe('Back to a list', () => {
  it('brings the cartridge home to the card of its deck, in front again, and Forward puts it in', () => {
    const from = { page: '/#built-and-shipped', href: APP_PAGE, stage: 'built-and-shipped' };
    open(from.page);
    deckActions.clickCardBehind(PROJECTS, APP);
    deckPage.faces(PROJECTS).should('deep.equal', ['A', 'B']);
    goThereAndBack(from, flightActions.clickCard, (kept) => {
      deckPage.frontName(PROJECTS).should('eq', APP);
      comesHome(from, kept);
      // The visitor came back to this card: the deck does not turn until the page has been away.
      clockActions.passTime(60_000);
      deckPage.positions(PROJECTS).should('deep.equal', ['1', '0']);
      siteActions.jumpTo('side-quests');
      shelvesPage.currentShelves().should('deep.equal', ['side-quests']);
      siteActions.jumpTo('built-and-shipped');
      shelvesPage.currentShelves().should('deep.equal', ['built-and-shipped']);
      clockActions.passTime(900);
      deckPage.positions(PROJECTS).should('deep.equal', ['0', '1']);
    });
  });

  it('brings the album’s cartridge home to the polaroid that was clicked', () => {
    open('/#latest-photos');
    homePage.latestThumbnailHrefs().then(([, second = '']) => {
      const from = { page: '/#latest-photos', href: second, stage: 'latest-photos' };
      goThereAndBack(from, flightActions.clickCard, () => {
        flightPage.marks().should('deep.equal', marked(from, 'back'));
        flightPage.carrierIsInACard().should('eq', true);
        flightPage.plays().should('deep.equal', [WHOLE]);
        flightActions.finishFlights();
        flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
        flightPage.carrierIsInACard().should('eq', false);
        flightPage.plays().should('have.length', 2);
        flightPage.playing().should('eq', 0);
      });
    });
  });

  it('gives the entry back to the browser when the page is left in the middle of the flight', () => {
    const from = { page: '/side-quests', href: STUDY_PAGE, stage: 'cart-shelves' };
    open(from.page);
    goThereAndBack(from, flightActions.clickShelfText, () => {
      flightPage.scrollRestoration().should('eq', 'manual');
      plugInActions.tellLeft();
      flightPage.scrollRestoration().should('eq', 'auto');
      flightPage.historyState().should('not.exist');
    });
  });

  it('gives the entry back to the browser where the flight home cannot be started', () => {
    open('/side-quests');
    flightActions.clickShelfText(STUDY_PAGE);
    opensTheEntry(STUDY_PAGE);
    plugInActions.breakAnimateFromTheNextPageOn();
    flightActions.goBack();
    sitePage.address().should('eq', '/side-quests');
    flightPage.scrollRestoration().should('eq', 'auto');
    flightPage.historyState().should('not.exist');
  });

  // Only Chrome can be asked for reduced motion.
  describe('with reduced motion wanted', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('is a link and the browser’s own Back, and nothing flies either way', () => {
      chromeActions.showIn('light');
      open('/#built-and-shipped');
      flightActions.clickCard(PRIVATE_PAGE);
      // At once: a page left for a flight is left by a timer, and the timers are held.
      sitePage.address().should('eq', PRIVATE_PAGE);
      flightActions.goBack();
      sitePage.address().should('eq', '/#built-and-shipped');
      // The frames in which a cartridge would set out for home.
      shelvesActions.letFramesPass();
      flightPage.plays().should('deep.equal', []);
      flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
    });

    // From the second shelf: at the foot of a list on a phone, Chrome may put the page a stop too high.
    it('is the browser’s to put where it was, with no place of the script’s kept', () => {
      const href = '/side-quests/fixture-sanitized';
      open('/side-quests');
      flightActions.clickShelfText(href);
      flightPage.historyState().should('exist');
      flightPage.position().then(({ scrollY }) => {
        expect(scrollY, 'where the list was left').to.be.greaterThan(0);
        opensTheEntry(href);
        chromeActions.showIn('light');
        flightActions.goBack();
        sitePage.address().should('eq', '/side-quests');
        flightPage.historyState().should('not.exist');
        sitePage.scrolled().should('be.closeTo', scrollY, 1);
        flightPage.plays().should('deep.equal', []);
      });
    });
  });

  it('comes back to where a list was scrolled to since, not to where its card was clicked', () => {
    const from = { page: '/side-quests', href: STUDY_PAGE, stage: 'cart-shelves' };
    open(from.page);
    goThereAndBack(from, flightActions.clickShelfText, () => {
      flightActions.finishFlights();
      flightPage.historyState().should('not.exist');
      siteActions.scrollDownTo(100_000);
      flightPage.position().then(({ scrollY }) => {
        flightActions.goForward();
        sitePage.address().should('eq', from.href);
        flightActions.goBack();
        sitePage.address().should('eq', from.page);
        flightPage.plays().should('deep.equal', [WHOLE]);
        sitePage.scrolled().should('be.closeTo', scrollY, 1);
      });
    });
  });

  // Only Chrome can be given a finger. The page rests between the title and the foot of a shelf that is
  // a little too tall for the window, as a phone's browser leaves the projects.
  describe('with a finger', { browser: { family: 'chromium' } }, () => {
    beforeEach(() => chromeActions.useAFinger());
    afterEach(() => chromeActions.useTheMouse());

    it('sends the cartridge that is tapped and brings it home, the page staying where it was', () => {
      const from = { page: '/projects', href: PRIVATE_PAGE, stage: 'cart-shelves' };
      const id = 'row-fixture-private';
      clockActions.takeClock();
      flightActions.holdTheFlights();
      siteActions.resizeTo(390, 663);
      fingerActions.visit(from.page, { shelves: [650, 600] });
      shelvesPage.root().should('not.have.attr', 'data-paged');
      shelvesPage.stop(id).then((stop) => {
        siteActions.scrollDownTo(Math.round(stop) + 60);
        siteActions.letThePageComeToRest();
        shelvesPage.offStop(id).should('be.closeTo', 60, 1);
        fingerActions.tap(listPage.cartridge(PRIVATE));
        waitsAboveTheSlot();
        shelvesPage.offStop(id).should('be.closeTo', 60, 1);
      });
      goThereAndBack(
        from,
        () => {},
        (kept) => {
          comesHome(from, kept);
          shelvesPage.offStop(id).should('be.closeTo', 60, 1);
        },
      );
    });
  });

  it('brings a cartridge home to the last shelf of a list, again when shown again, and Forward puts it in', () => {
    const from = { page: '/side-quests', href: SCRIPT_PAGE, stage: 'cart-shelves' };
    open(from.page);
    goThereAndBack(from, flightActions.clickShelfText, (kept) => {
      // A click on a card while the cartridge is on its way home is the browser's.
      plugInActions.watchNextClick();
      flightActions.activateCard(SCRIPT_PAGE);
      plugInPage.lastClickWasLeftToTheBrowser().should('eq', true);
      comesHome(from, kept);
      // As a page brought back from the back-forward cache does: it arrives again, at once.
      plugInActions.showAgain();
      flightPage.marks().should('deep.equal', marked(from, 'back'));
      flightPage.plays().should('deep.equal', [WHOLE, WHOLE]);
      flightActions.finishFlights();
      flightPage.marks().should('deep.equal', flightPage.NOTHING_MARKED);
    });
    flightActions.goForward();
    sitePage.address().should('eq', SCRIPT_PAGE);
    slotBarActions.finishWayIn();
    slotBarPage.plugged().should('eq', true);
    slotBarPage.inTheSlot().its('title').should('eq', 'Fixture script');
  });
});

describe('The script that loads a cartridge', () => {
  it('is on the home page, on each list and on an entry’s page, and not on About', () => {
    for (const [path, has] of [
      ['/', true],
      ['/projects', true],
      ['/side-quests', true],
      ['/photos', true],
      [APP_PAGE, true],
      ['/about', false],
    ] as const) {
      servedPage.moduleScripts(path).should((tags) =>
        expect(
          tags.some((tag) => tag.includes('PlugIn')),
          path,
        ).to.eq(has),
      );
    }
  });
});
