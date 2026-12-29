// The home page's shelves: where the page rests, what moves it and which shelf it says it is on. What
// the decks on them do is in deck.cy.ts.
import * as chromeActions from '../actions/chrome';
import * as clockActions from '../actions/clock';
import * as deckActions from '../actions/deck';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
import * as slotBarActions from '../actions/slot-bar';
import * as a11yPage from '../pages/a11y';
import * as deckPage from '../pages/deck';
import * as homePage from '../pages/home';
import * as shelvesPage from '../pages/shelves';
import type { ShelfName } from '../pages/shelves';
import * as sitePage from '../pages/site';

const PRODUCTS = 'Built and shipped';
const SIDE = 'Side projects';
const PHOTOS = 'Latest photos';
const { SHELF_IDS } = shelvesPage;
// What stands over the first shelf, which is where the top of the page rests.
const TOP = 'introduction';

const LAST_PRODUCT = 'Fixture app';
const FIRST_SIDE = 'Fixture public study';
// Behind the first, with two faces: it turns over as it comes to the front.
const LAST_SIDE = 'Fixture script';

// The home page in a window of this size, once its scripts have run.
function open({ width = 1280, height = 800, path = '/', withoutScrollEnd = false } = {}): void {
  siteActions.resizeTo(width, height);
  shelvesActions.visit(path, { withoutScrollEnd });
  deckPage.deck(PRODUCTS).should('have.attr', 'data-deck-live');
  shelvesPage.currentShelves().should('have.length', 1);
}

function restsAt(id: string): void {
  shelvesPage.offStop(id).should('be.closeTo', 0, 1);
}

// The home page with its timers held: a move is over when the test says that its time has passed.
// With `makeNone` the page asks for its moves and stays where it is, with `loseTheFirst` for the first
// of them alone.
function openHeld({
  makeNone = false,
  loseTheFirst = false,
  ...options
}: NonNullable<Parameters<typeof open>[0]> &
  NonNullable<Parameters<typeof shelvesActions.watchMoves>[0]> = {}): void {
  clockActions.takeClock();
  open(options);
  shelvesActions.watchMoves({ makeNone, loseTheFirst });
}

// With the timers held: lets the page come to rest and any move be over, and a gesture that waited for
// its end make another. A scroll heard after the time has passed would put that end off for good.
function letTheMoveBeOver(): void {
  siteActions.letThePageComeToRest();
  clockActions.passTime(5000);
  shelvesActions.letFramesPass();
}

// The one shelf that is current. A window too low for the rail has no light to read.
function isCurrent(shelf: ShelfName): void {
  shelvesPage.currentShelves().should('deep.equal', [SHELF_IDS[shelf]]);
}

// The one shelf that is current, and the one light that is lit.
function isOn(shelf: ShelfName): void {
  isCurrent(shelf);
  shelvesPage.litLights().should('deep.equal', [`#${SHELF_IDS[shelf]}`]);
}

describe('The shelves of the home page', () => {
  it('are paged at 1280 by 800, the first current at the top and its light lit, and the introduction neither numbered nor lit', () => {
    open();
    shelvesPage.root().should('have.attr', 'data-paged');
    sitePage.scrolled().should('equal', 0);
    isOn(PRODUCTS);
    shelvesPage.rail().should('be.visible');
    shelvesPage.overNumbers().should('have.length', 0);
    shelvesPage.shelfNumbers().should('deep.equal', ['01 / 03', '02 / 03', '03 / 03']);
  });

  it('come to rest one at a time for the notches of a wheel, down to the end and back to the top', () => {
    open();
    shelvesActions.notch(1, 1000);
    restsAt(SHELF_IDS[PRODUCTS]);
    shelvesPage.underTheLead(SHELF_IDS[PRODUCTS]).should('be.closeTo', 0, 1);
    isOn(PRODUCTS);
    shelvesActions.notch(1, 2000);
    restsAt(SHELF_IDS[SIDE]);
    shelvesPage.underTheLead(SHELF_IDS[SIDE]).should('be.closeTo', 0, 1);
    isOn(SIDE);
    shelvesActions.notch(1, 3000);
    restsAt(SHELF_IDS[PHOTOS]);
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(PHOTOS);
    shelvesActions.notch(-1, 4000);
    restsAt(SHELF_IDS[SIDE]);
    isOn(SIDE);
    shelvesActions.notch(-1, 5000);
    restsAt(SHELF_IDS[PRODUCTS]);
    isOn(PRODUCTS);
    shelvesActions.notch(-1, 6000);
    sitePage.scrolled().should('equal', 0);
    isOn(PRODUCTS);
  });

  // With the timers held, the move is over when the test says so: a gesture left waiting would then
  // make a second one.
  it('move one stop for six notches within 125ms', () => {
    openHeld();
    shelvesActions.wheel(Array.from({ length: 6 }, (_, n) => [n * 25, 100] as const));
    shelvesPage.movesAsked().should('equal', 1);
    restsAt(SHELF_IDS[PRODUCTS]);
    letTheMoveBeOver();
    shelvesPage.movesAsked().should('equal', 1);
  });

  it('go on to the end of the page for a wheel that keeps turning', () => {
    open();
    shelvesActions.keepTurningToTheEnd();
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(PHOTOS);
  });

  // A wheel is one gesture for as long as its events come close together, by the time each was made.
  // With the timers held, the move is over when the test says so, and the same gesture goes on. A busy
  // page is told of two notches in one event.
  for (const [told, sizes] of [
    ['evenly', [18, 18]],
    ['of one notch and of two', [120, 240]],
  ] as const) {
    it(`light the first shelf that rests at the end for a wheel that keeps turning, told ${told}, and the next for a new gesture`, () => {
      const turning = (from: number) =>
        Array.from({ length: 40 }, (_, n) => [from + n * 40, sizes[n % 2] ?? 0] as const);
      openHeld({ height: 1300 });
      shelvesActions.wheel(turning(0));
      letTheMoveBeOver();
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
      isOn(SIDE);
      shelvesActions.wheel(turning(1600));
      shelvesActions.letFramesPass();
      isOn(SIDE);
      shelvesPage.movesAsked().should('equal', 1);
      shelvesActions.notch(1, 4000);
      isOn(PHOTOS);
      shelvesPage.movesAsked().should('equal', 1);
    });
  }

  // Only Chrome can be given a real mouse.
  it(
    'do not move under a press of the mouse on a card of a shelf that is only partly in view',
    { browser: { family: 'chromium' } },
    () => {
      open();
      shelvesActions.notch(1, 1000);
      restsAt(SHELF_IDS[PRODUCTS]);
      shelvesPage.underTheBar(shelvesPage.shelf(SIDE)).should('be.greaterThan', 8);
      // A card that is still turning over is edge on, and a press can go past it.
      deckPage.faces(SIDE).its(0).should('equal', 'B');
      shelvesPage.stop(SHELF_IDS[PRODUCTS]).then((stop) => {
        shelvesActions.noteWhereThePageIsLeft();
        shelvesActions.clickWithTheMouse(deckPage.card(SIDE, FIRST_SIDE));
        sitePage.address().should('eq', '/side-projects/fixture-public');
        shelvesPage.leftAt().should('be.closeTo', stop, 1);
      });
    },
  );

  it('come to their stop for a light of the rail, which gives the shelf the focus', () => {
    open();
    shelvesActions.pressLight(PHOTOS);
    restsAt(SHELF_IDS[PHOTOS]);
    isOn(PHOTOS);
    shelvesPage.shelf(PHOTOS).should('have.focus');
    shelvesActions.pressLight(PRODUCTS);
    restsAt(SHELF_IDS[PRODUCTS]);
    isOn(PRODUCTS);
  });

  // A tall window shows the last two whole at the end of the page, where the last would be the
  // current one but for the light that was pressed.
  it('light the light that was pressed, also where two shelves share the end of the page', () => {
    open({ width: 1280, height: 1300 });
    shelvesActions.pressLight(PHOTOS);
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(PHOTOS);
    shelvesActions.pressLight(SIDE);
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(SIDE);
  });

  // There the last two share the end of the page, and each has its turn. With the timers held, each
  // notch is made with the page at rest and the move before it over.
  it('light one shelf after another for the notches of a wheel in a tall window, the page moving where it can', () => {
    openHeld({ height: 1300 });
    isOn(PRODUCTS);
    shelvesActions.notch(1, 1000);
    letTheMoveBeOver();
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(SIDE);
    // The second leads to the last, and the third to nothing.
    for (const time of [2000, 3000]) {
      shelvesActions.notch(1, time);
      isOn(PHOTOS);
      shelvesActions.letFramesPass();
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
      isOn(PHOTOS);
    }
    shelvesPage.movesAsked().should('equal', 1);
    shelvesActions.notch(-1, 4000);
    sitePage.scrolled().should('equal', 0);
    isOn(PRODUCTS);
  });

  // From the last card of the first shelf into the second: at the top of the page the first may be
  // wholly in view, and then nothing has to move for it. cy.press() sends the key through the browser
  // itself, which Cypress cannot do in WebKit.
  it('come to the stop of a shelf that Tab goes into', { browser: '!webkit' }, () => {
    open();
    siteActions.focus(deckPage.link(PRODUCTS, LAST_PRODUCT));
    siteActions.pressTab();
    shelvesPage.shelfLink(SIDE, 'All side projects').should('have.focus');
    restsAt(SHELF_IDS[SIDE]);
    isOn(SIDE);
  });

  it('rest on a stop after End and after Home', { browser: '!webkit' }, () => {
    open();
    siteActions.focus(sitePage.navLink('About'));
    shelvesActions.pressEnd();
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(PHOTOS);
    shelvesActions.pressHome();
    sitePage.scrolled().should('equal', 0);
    isOn(PRODUCTS);
  });

  it('open at the shelf that the address names', () => {
    open({ path: '/#side-projects' });
    restsAt(SHELF_IDS[SIDE]);
    isOn(SIDE);
  });

  it('open at the shelf that the address names, not paged', () => {
    open({ height: 450, path: '/#side-projects' });
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesActions.letFramesPass();
    isCurrent(SIDE);
  });

  it('open at the shelf that the address names, where it shares the end of the page', () => {
    open({ height: 1300, path: '/#side-projects' });
    shelvesActions.letFramesPass();
    isOn(SIDE);
  });

  // The browser jumps there itself, and a tall window shows the last two whole at the page's end.
  it('light the shelf that a link within the page leads to, also where the next shares its stop', () => {
    open({ height: 1300 });
    siteActions.jumpTo(SHELF_IDS[SIDE]);
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    shelvesActions.letFramesPass();
    isOn(SIDE);
  });

  it('keep the light that was pressed on a page back from the browser’s cache', () => {
    open({ height: 1300 });
    shelvesActions.pressLight(SIDE);
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(SIDE);
    shelvesActions.leaveAndReturnFromTheCache();
    shelvesActions.letFramesPass();
    isOn(SIDE);
  });

  // Of the room between header and bar, where the stage is drawn between its two limits. In a wide
  // font the facts of a side project take a second line, and its deck is that much taller.
  it('are each, with the gap under it, the share of the room that a window is to hold them by', () => {
    open({ width: 1920, height: 950 });
    for (const shelf of [PRODUCTS, SIDE] as const) {
      shelvesPage.stageZoom(shelf).should('be.within', 0.71, 0.99);
    }
    shelvesPage.shareWithItsGap(PRODUCTS).should('be.closeTo', 1 / 1.8, 0.02 / 1.8);
    shelvesPage.shareWithItsGap(SIDE).should('be.within', 0.98 / 1.8, 1 / 1.65);
  });

  // The stage cuts its cards off at the sides only: one may reach a little past its foot, into the
  // gap, and no further. At 1920 by 1300 the stages are at full size. Each is measured with its shelf
  // at rest and no deck about to turn: a stage still coming up is drawn smaller than it will be.
  for (const [width, height] of [
    [1280, 800],
    [1920, 950],
    [1920, 1300],
    [390, 844],
  ] as const) {
    it(`cut off no card of a deck and lay none over a title line, at ${width} by ${height}`, () => {
      clockActions.takeClock();
      open({ width, height });
      for (const shelf of [PRODUCTS, SIDE] as const) {
        siteActions.jumpTo(SHELF_IDS[shelf]);
        restsAt(SHELF_IDS[shelf]);
        shelvesPage.roomRoundTheCards(shelf).should(({ underTheLine, aboveTheNext, cutBelow }) => {
          expect(underTheLine).to.be.at.least(0);
          expect(aboveTheNext).to.be.at.least(0);
          expect(cutBelow).to.equal(false);
        });
      }
    });
  }

  // All the suite's browsers have view timelines. The build's minifier can lose them.
  it('have a stage faint on its way up, and again once it has gone under the header', () => {
    open();
    siteActions.jumpTo(SHELF_IDS[PRODUCTS]);
    restsAt(SHELF_IDS[PRODUCTS]);
    shelvesPage.stageOpacity(SIDE).should('be.lessThan', 1);
    siteActions.jumpTo(SHELF_IDS[PHOTOS]);
    restsAt(SHELF_IDS[PHOTOS]);
    shelvesPage.stageOpacity(PRODUCTS).should('be.lessThan', 1);
  });

  // Nobody sees such a stage, but what reads the page without scrolling it, as Lighthouse does,
  // judges the contrast of its words. The first shelf, on its way up there, is the control.
  it('hold no stage faint that is still to come up, in a phone’s window with the page at its top', () => {
    open({ width: 390, height: 844 });
    shelvesPage.root().should('have.attr', 'data-paged');
    shelvesPage.stageOpacity(PRODUCTS).should('be.lessThan', 1);
    for (const shelf of [SIDE, PHOTOS] as const) {
      shelvesPage.stageBelowTheBar(shelf).should('be.at.least', 0);
      shelvesPage.stageOpacity(shelf).should('equal', 1);
    }
  });

  it('do not fade a stage that is still in view at the end of the page', () => {
    open();
    siteActions.jumpTo(SHELF_IDS[PHOTOS]);
    restsAt(SHELF_IDS[PHOTOS]);
    shelvesPage.stageOpacity(SIDE).should('equal', 1);
    shelvesPage.stageOpacity(PHOTOS).should('equal', 1);
  });

  it('are a little over half of the room tall at 1280 by 800, a deck’s stage drawn smaller', () => {
    open();
    for (const shelf of [PRODUCTS, SIDE] as const) {
      shelvesPage.shareOfTheRoom(shelf).should('be.within', 1 / 2, 1 / 1.6);
      shelvesPage.stageZoom(shelf).should('be.lessThan', 1);
    }
  });

  it('have their stages at full size in a window with room for them', () => {
    open({ width: 1920, height: 1300 });
    for (const shelf of [PRODUCTS, SIDE] as const) {
      shelvesPage.stageZoom(shelf).should('equal', 1);
    }
  });

  for (const width of [390, 320]) {
    it(`let nothing stick out sideways at ${width} wide, with no rail`, () => {
      open({ width, height: 844 });
      shelvesPage.railElement().should('not.be.visible');
      sitePage.layoutWidth().should('eq', width);
      sitePage.scrollWidth().should('be.at.most', width);
    });
  }

  it('are paged on a phone, with the foot of the introduction clear of the bar at the top', () => {
    open({ width: 390, height: 844 });
    shelvesPage.root().should('have.attr', 'data-paged');
    shelvesPage.introductionUnderTheBar().should('be.at.most', 0);
  });

  // The introduction with its margin is what decides it here.
  it('hide nothing of the introduction under the bar at 390 by 760, or are not paged there', () => {
    open({ width: 390, height: 760 });
    shelvesPage.clearOrNotPaged(homePage.heroLink('Email me')).should('equal', true);
  });

  it('are not paged in a window too short for them: no snapping, the wheel left to the browser, and the current shelf following the scroll', () => {
    open({ width: 1280, height: 450 });
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesPage.snapping().should('equal', 'none');
    shelvesActions.notch(1, 1000);
    shelvesPage.wheelsTaken().should('equal', 0);
    siteActions.jumpTo(SHELF_IDS[SIDE]);
    isCurrent(SIDE);
  });

  // The wheel and the fingers then move the window about over the enlarged page, and it has to stay
  // where they leave it.
  it('are not paged while a pinch has enlarged the page, which stays where it is put, and are again at its own size', () => {
    open({ path: `/#${SHELF_IDS[SIDE]}` });
    restsAt(SHELF_IDS[SIDE]);
    shelvesActions.enlargeWithAPinch();
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesPage.snapping().should('equal', 'none');
    siteActions.letThePageComeToRest();
    restsAt(SHELF_IDS[SIDE]);
    shelvesPage.stop(SHELF_IDS[SIDE]).then((stop) => {
      siteActions.scrollDownTo(Math.round(stop) - 100);
      siteActions.letThePageComeToRest();
      shelvesPage.offStop(SHELF_IDS[SIDE]).should('be.closeTo', -100, 1);
    });
    shelvesActions.watchMoves();
    shelvesActions.notch(1, 1000);
    shelvesPage.wheelsTaken().should('equal', 0);
    siteActions.focus(shelvesPage.shelfLink(PHOTOS, 'All photos'));
    shelvesActions.letFramesPass();
    shelvesPage.movesAsked().should('equal', 0);
    siteActions.focus(shelvesPage.shelfLink(SIDE, 'All side projects'));
    shelvesActions.pinchBackToItsOwnSize();
    shelvesPage.root().should('have.attr', 'data-paged');
    shelvesActions.notch(-1, 2000);
    shelvesPage.wheelsTaken().should('equal', 1);
    shelvesPage.movesAsked().should('equal', 1);
    restsAt(SHELF_IDS[PRODUCTS]);
  });

  // The page's own script alone moves it for the focus where it is paged, to the shelf's stop; where
  // it is not, the deck's script keeps the card's link clear of the bar.
  it('come to their stop for the focus on a card, and no further', () => {
    // From where the card shows already, and the browser has nothing to scroll.
    open({ path: `/#${SHELF_IDS[PRODUCTS]}` });
    restsAt(SHELF_IDS[PRODUCTS]);
    deckActions.focusCard(SIDE, LAST_SIDE);
    restsAt(SHELF_IDS[SIDE]);
    // Once the card has come to the front, and turned over, the page is where it was.
    deckPage.frontName(SIDE).should('equal', LAST_SIDE);
    deckPage.faces(SIDE).its(6).should('equal', 'B');
    siteActions.letThePageComeToRest();
    restsAt(SHELF_IDS[SIDE]);
    shelvesPage.underTheBar(deckPage.link(SIDE, LAST_SIDE)).should('be.lessThan', 0);
  });

  // The card is still turning over as the wheel is turned, and no longer once the page is there. In a
  // window as low as this one its link is then out of sight, below the bar.
  it('go back with the wheel from a card that has the focus, and are not brought to it again', () => {
    open({ height: 520, path: `/#${SHELF_IDS[SIDE]}` });
    restsAt(SHELF_IDS[SIDE]);
    deckActions.focusCard(SIDE, LAST_SIDE);
    shelvesActions.letFramesPass();
    shelvesActions.notch(-1, 1000);
    deckPage.frontName(SIDE).should('equal', LAST_SIDE);
    deckPage.faces(SIDE).its(6).should('equal', 'B');
    siteActions.letThePageComeToRest();
    restsAt(SHELF_IDS[PRODUCTS]);
  });

  it('leave a focused card clear of the bar where the page is not paged', () => {
    open({ width: 1280, height: 450 });
    shelvesPage.root().should('not.have.attr', 'data-paged');
    // All of the link in sight, so that only the card's coming to the front can take it under the bar.
    slotBarActions.focusCardFromAboveTheBar(PRODUCTS, LAST_PRODUCT);
    deckPage.frontName(PRODUCTS).should('equal', LAST_PRODUCT);
    deckPage.faces(PRODUCTS).its(1).should('equal', 'B');
    siteActions.letThePageComeToRest();
    shelvesPage.underTheBar(deckPage.link(PRODUCTS, LAST_PRODUCT)).should('be.at.most', 0.5);
  });

  // The browser's own scroll to what takes the focus ends a move under way.
  it('come to the stop of a shelf that the focus moves on within while the page is on its way', () => {
    open();
    shelvesActions.focusOneAndAsThePageMovesAnother(
      shelvesPage.shelfLink(SIDE, 'All side projects'),
      deckPage.link(SIDE, FIRST_SIDE),
    );
    restsAt(SHELF_IDS[SIDE]);
    shelvesPage.showsInFull(deckPage.link(SIDE, FIRST_SIDE)).should('equal', true);
  });

  // A link in the header is in view wherever the page is, but the browser's scroll to it ends a move
  // under way all the same.
  it('go on to the stop they were on their way to when the focus moves to a link in the header', () => {
    open();
    shelvesActions.focusOneAndAsThePageMovesAnother(
      shelvesPage.shelfLink(SIDE, 'All side projects'),
      sitePage.navLink('About'),
    );
    restsAt(SHELF_IDS[SIDE]);
    sitePage.navLink('About').should('have.focus');
  });

  it('stay where they are for the focus on a link in the header with no move under way', () => {
    open({ path: `/#${SHELF_IDS[SIDE]}` });
    restsAt(SHELF_IDS[SIDE]);
    shelvesActions.watchMoves();
    siteActions.focus(sitePage.navLink('About'));
    shelvesActions.letFramesPass();
    shelvesPage.movesAsked().should('equal', 0);
    restsAt(SHELF_IDS[SIDE]);
  });

  // It comes before the header, at the very top of the document.
  it('show the skip link in the window when it takes the focus while the page is on its way', () => {
    // With the timers held, the move is under way for as long as the test needs it, on a slow machine too.
    openHeld();
    shelvesActions.notchAndAsThePageMoves('focus', sitePage.skipLink());
    siteActions.letThePageComeToRest();
    sitePage.skipLink().should('have.focus');
    sitePage.skipLinkInWindow().should('equal', true);
    restsAt(SHELF_IDS[PRODUCTS]);
  });

  // It gives the focus to what holds the shelves, and the browser jumps to the top of that.
  it('stay at their top for the skip link followed while the page is on its way', () => {
    openHeld();
    siteActions.focus(sitePage.skipLink());
    shelvesActions.notchAndAsThePageMoves('click', sitePage.skipLink());
    sitePage.main().should('have.focus');
    // Chrome's own jump may fall short, as it has a smooth scroll to break off.
    shelvesPage.lastMove().its('top').should('equal', 0);
    siteActions.letThePageComeToRest();
    sitePage.scrolled().should('equal', 0);
  });

  // The same with the keys themselves. cy.press() cannot send them in WebKit.
  it(
    'come to the stop of a shelf that Tab goes into and on within before the page is there',
    { browser: '!webkit' },
    () => {
      open();
      siteActions.focus(deckPage.link(PRODUCTS, LAST_PRODUCT));
      siteActions.pressTab();
      shelvesActions.letFramesPass();
      siteActions.pressTab();
      deckPage.link(SIDE, FIRST_SIDE).should('have.focus');
      restsAt(SHELF_IDS[SIDE]);
      isOn(SIDE);
      shelvesPage.showsInFull(shelvesPage.focused()).should('equal', true);
    },
  );

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    it(`show in full what takes the focus back in the introduction and on in the footer, at ${width} by ${height}`, () => {
      open({ width, height });
      siteActions.focus(shelvesPage.shelfLink(SIDE, 'All side projects'));
      restsAt(SHELF_IDS[SIDE]);
      siteActions.focus(homePage.heroLink('Email me'));
      restsAt(TOP);
      shelvesPage.showsInFull(homePage.heroLink('Email me')).should('equal', true);
      siteActions.focus(shelvesPage.shelfLink(SIDE, 'All side projects'));
      restsAt(SHELF_IDS[SIDE]);
      siteActions.focus(sitePage.footerLink('GitHub'));
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
      shelvesPage.showsInFull(sitePage.footerLink('GitHub')).should('equal', true);
    });
  }

  // A browser says that a window has the focus again with a `focusin` like any other.
  it('stay where they are when the window has the focus back', () => {
    open();
    const link = () => shelvesPage.shelfLink(SIDE, 'All side projects');
    siteActions.focus(link());
    restsAt(SHELF_IDS[SIDE]);
    shelvesActions.notch(-1, 1000);
    restsAt(SHELF_IDS[PRODUCTS]);
    shelvesActions.watchMoves();
    shelvesActions.sayFocusIsBack(link());
    shelvesActions.letFramesPass();
    shelvesPage.movesAsked().should('equal', 0);
    // The same without the window having lost it is a move of the focus, which the page follows.
    shelvesActions.sayFocusIsBack(link(), { windowLeft: false });
    shelvesPage.movesAsked().should('equal', 1);
    restsAt(SHELF_IDS[SIDE]);
  });

  // Browsers give the focus back on a page they bring back from their cache, too.
  it('make no move of their own for the focus given back on a return from the cache', () => {
    open();
    const link = () => shelvesPage.shelfLink(SIDE, 'All side projects');
    siteActions.focus(link());
    restsAt(SHELF_IDS[SIDE]);
    shelvesActions.notch(-1, 1000);
    restsAt(SHELF_IDS[PRODUCTS]);
    shelvesActions.watchMoves();
    shelvesActions.leaveAndReturnFromTheCache();
    shelvesActions.sayFocusIsBack(link(), { windowLeft: false });
    shelvesActions.letFramesPass();
    shelvesPage.movesAsked().should('equal', 0);
  });

  describe('during a move', () => {
    // A second notch while the first move is under way, to wait for its end.
    function withOneWaiting(): void {
      shelvesActions.notch(1, 0);
      shelvesActions.notch(1, 1000);
      shelvesPage.movesAsked().should('equal', 1);
    }

    it('make the wheel wait until 60ms after the scroll has ended', { browser: '!webkit' }, () => {
      openHeld();
      shelvesActions.notchAndHearItEnd(1, 0);
      clockActions.passTime(59);
      shelvesActions.notch(1, 1000);
      shelvesPage.movesAsked().should('equal', 1);
      clockActions.passTime(1);
      shelvesPage.movesAsked().should('equal', 2);
      restsAt(SHELF_IDS[SIDE]);
    });

    // Two shelves rest at the end of a page in a window as tall as this.
    it('leave the first shelf at the end lit for a gesture that waited, and light the next for one made at rest', () => {
      openHeld({ height: 1300 });
      withOneWaiting();
      letTheMoveBeOver();
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
      isOn(SIDE);
      shelvesActions.notch(1, 2000);
      isOn(PHOTOS);
      shelvesPage.movesAsked().should('equal', 1);
    });

    it('are over 150ms after the page is still where the end of the scroll is never said', () => {
      openHeld({ withoutScrollEnd: true });
      withOneWaiting();
      restsAt(SHELF_IDS[PRODUCTS]);
      siteActions.letThePageComeToRest();
      clockActions.passTime(150);
      shelvesPage.movesAsked().should('equal', 2);
      restsAt(SHELF_IDS[SIDE]);
    });

    it('are not over for as long as the page still scrolls', () => {
      openHeld({ makeNone: true });
      withOneWaiting();
      for (let scrolled = 0; scrolled < 12; scrolled += 1) {
        shelvesActions.sayItScrolled();
        clockActions.passTime(149);
      }
      shelvesPage.movesAsked().should('equal', 1);
      clockActions.passTime(1);
      shelvesPage.movesAsked().should('equal', 2);
    });

    it('are asked for once more after 1400ms where the page never scrolls, and not a third time', () => {
      openHeld({ makeNone: true });
      shelvesActions.notch(1, 0);
      clockActions.passTime(1399);
      shelvesPage.movesAsked().should('equal', 1);
      clockActions.passTime(1);
      shelvesPage.movesAsked().should('equal', 2);
      clockActions.passTime(60_000);
      shelvesPage.movesAsked().should('equal', 2);
    });

    it('are over 1400ms after they were asked for the second time, where the page never scrolls', () => {
      openHeld({ makeNone: true });
      withOneWaiting();
      clockActions.passTime(1400);
      shelvesPage.movesAsked().should('equal', 2);
      clockActions.passTime(1399);
      shelvesPage.movesAsked().should('equal', 2);
      clockActions.passTime(1);
      shelvesPage.movesAsked().should('equal', 3);
    });

    // Two shelves rest at the end, and the light is on the one that the notch led to.
    it('come to their stop, and light the shelf, for the second asking where the first was lost', () => {
      openHeld({ height: 1300, loseTheFirst: true });
      shelvesActions.notch(1, 0);
      clockActions.passTime(1400);
      siteActions.letThePageComeToRest();
      shelvesPage.movesAsked().should('equal', 2);
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
      isOn(SIDE);
    });

    it('light the shelf the wheel led to, also where a link in the header takes the focus on the way', () => {
      openHeld({ height: 1300 });
      shelvesActions.notchAndAsThePageMoves('focus', sitePage.navLink('About'));
      sitePage.navLink('About').should('have.focus');
      letTheMoveBeOver();
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
      isOn(SIDE);
    });

    it('forget the wheel that waits when a light is pressed', () => {
      openHeld();
      withOneWaiting();
      shelvesActions.pressLight(PHOTOS);
      restsAt(SHELF_IDS[PHOTOS]);
      letTheMoveBeOver();
      shelvesPage.movesAsked().should('equal', 2);
    });

    it('forget the wheel that waits when the focus is moved', () => {
      openHeld();
      withOneWaiting();
      siteActions.focus(shelvesPage.shelfLink(PHOTOS, 'All photos'));
      restsAt(SHELF_IDS[PHOTOS]);
      letTheMoveBeOver();
      shelvesPage.movesAsked().should('equal', 2);
    });

    it('make no further move on a window that has become too short', () => {
      openHeld();
      withOneWaiting();
      siteActions.resizeTo(1280, 450);
      shelvesPage.root().should('not.have.attr', 'data-paged');
      letTheMoveBeOver();
      shelvesPage.movesAsked().should('equal', 1);
    });

    it('leave nothing waiting, and the wheel free, on a page back from the browser’s cache', () => {
      openHeld();
      withOneWaiting();
      shelvesActions.leaveAndReturnFromTheCache();
      clockActions.passTime(5000);
      shelvesPage.movesAsked().should('equal', 1);
      shelvesActions.notch(1, 2000);
      shelvesPage.movesAsked().should('equal', 2);
    });

    it('go back to a shelf that the focus returns to as the page is leaving it', () => {
      openHeld();
      shelvesActions.pressLight(PRODUCTS);
      restsAt(SHELF_IDS[PRODUCTS]);
      letTheMoveBeOver();
      siteActions.focus(shelvesPage.shelfLink(PRODUCTS, 'All products'));
      shelvesActions.focusOneAndAsThePageMovesAnother(
        shelvesPage.shelfLink(SIDE, 'All side projects'),
        shelvesPage.shelfLink(PRODUCTS, 'All products'),
      );
      shelvesPage.stop(SHELF_IDS[PRODUCTS]).then((stop) => {
        shelvesPage.lastMove().its('top').should('be.closeTo', stop, 1);
      });
      restsAt(SHELF_IDS[PRODUCTS]);
      isOn(PRODUCTS);
    });

    // As `Home` does: the browser takes the page away while the move is still taken to be under way.
    it('move again to where a move was bound once the browser has scrolled elsewhere', () => {
      openHeld();
      shelvesActions.notch(1, 0);
      restsAt(SHELF_IDS[PRODUCTS]);
      siteActions.scrollDownTo(0);
      sitePage.scrolled().should('equal', 0);
      shelvesActions.pressLight(PRODUCTS);
      // Without a scroll asked for, the page would stay where the browser's took it.
      restsAt(SHELF_IDS[PRODUCTS]);
    });
  });

  // Only Chrome can be asked for reduced motion.
  describe('with reduced motion wanted', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('are paged, move at once, and have no stage faint or small anywhere', () => {
      chromeActions.showIn('light');
      open();
      shelvesPage.root().should('have.attr', 'data-paged');
      const plain = Array(4).fill('1 none');
      shelvesPage.looks().should('deep.equal', plain);
      shelvesActions.watchMoves();
      shelvesActions.notch(1, 1000);
      shelvesPage.lastMove().its('behavior').should('equal', 'auto');
      restsAt(SHELF_IDS[PRODUCTS]);
      shelvesPage.looks().should('deep.equal', plain);
    });
  });

  // Only Chrome can be set to another text size.
  describe('with text at twice the size', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.setTextSize(16));

    for (const width of [390, 320]) {
      it(`let nothing stick out sideways at ${width} wide, a title taking a second line`, () => {
        chromeActions.setTextSize(32);
        open({ width, height: 844 });
        shelvesPage.titleLines(PRODUCTS).should('be.greaterThan', 1);
        sitePage.scrollWidth().should('be.at.most', width);
      });
    }
  });

  // With motion allowed, as a visitor at rest has it: the next shelf is partly in view.
  describe('at every stop', () => {
    function keepsContrast(width: number, height: number): void {
      clockActions.takeClock();
      open({ width, height });
      for (const id of [TOP, ...Object.values(SHELF_IDS)]) {
        siteActions.jumpTo(id);
        restsAt(id);
        a11yPage.faintWordsInView().should('deep.equal', []);
      }
      // The footer can put the end a stop of its own past the last shelf's.
      siteActions.scrollToEnd();
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
      a11yPage.faintWordsInView().should('deep.equal', []);
    }

    const SIZES = [
      [1280, 800],
      [1280, 1300],
      [390, 844],
    ] as const;

    for (const [width, height] of SIZES) {
      it(`keep the contrast the site promises in all that is in view, at ${width} by ${height}`, () => {
        keepsContrast(width, height);
      });
    }

    // Only Chrome can be asked for a scheme, and it is put back however a test ends.
    describe('in the dark scheme', { browser: { family: 'chromium' } }, () => {
      beforeEach(() => chromeActions.showSchemeInMotion('dark'));
      afterEach(() => chromeActions.showAsUsual());

      for (const [width, height] of SIZES) {
        it(`keep the contrast too, at ${width} by ${height}`, () => {
          keepsContrast(width, height);
        });
      }
    });

    it('control: the words of a faint stage are reported, those on its cards too', () => {
      open();
      shelvesActions.fadeTheStages();
      siteActions.jumpTo(SHELF_IDS[PRODUCTS]);
      restsAt(SHELF_IDS[PRODUCTS]);
      a11yPage.faintWordsInView().should((found) => {
        expect(
          found.some((line) => / not (3|4\.5)$/.test(line)),
          'worked out',
        ).to.equal(true);
        expect(
          found.some((line) => !/ not (3|4\.5)$/.test(line)),
          'from axe',
        ).to.equal(true);
      });
    });
  });
});
