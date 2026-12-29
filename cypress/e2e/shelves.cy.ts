// The home page's shelves: where the page rests, what moves it and which shelf it says it is on. What
// the decks on them do is in deck.cy.ts.
import * as chromeActions from '../actions/chrome';
import * as deckActions from '../actions/deck';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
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

const FIRST_PRODUCT = 'Fixture private product';
const FIRST_SIDE = 'Fixture public study';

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

// The one shelf that is current, and the one light that is lit.
function isOn(shelf: ShelfName): void {
  shelvesPage.currentShelves().should('deep.equal', [SHELF_IDS[shelf]]);
  shelvesPage.litLights().should('deep.equal', [`#${SHELF_IDS[shelf]}`]);
}

describe('The shelves of the home page', () => {
  it('are paged at 1280 by 800, the first current at the top and its light lit, and the introduction neither numbered nor lit', () => {
    open();
    shelvesPage.root().should('have.attr', 'data-paged');
    shelvesPage.scrolled().should('equal', 0);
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
    shelvesPage.scrolled().should('equal', 0);
    isOn(PRODUCTS);
  });

  // The notch that follows goes on by one, which it would not if six had moved the page further or
  // left a move waiting.
  it('move one stop for six notches within 125ms', () => {
    open();
    shelvesActions.wheel(Array.from({ length: 6 }, (_, n) => [n * 25, 100] as const));
    restsAt(SHELF_IDS[PRODUCTS]);
    shelvesActions.notch(1, 2000);
    restsAt(SHELF_IDS[SIDE]);
  });

  it('go on to the end of the page for a wheel that keeps turning', () => {
    open();
    shelvesActions.keepTurningToTheEnd();
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(PHOTOS);
  });

  // Only Chrome can be given a real mouse.
  it(
    'do not move under a press of the mouse on a card of a shelf that is only partly in view',
    { browser: { family: 'chromium' } },
    () => {
      open();
      shelvesPage.lastShelfChange().should('deep.equal', { id: SHELF_IDS[PRODUCTS], whole: false });
      shelvesActions.noteWhereThePageIsLeft();
      shelvesActions.clickWithTheMouse(deckPage.card(PRODUCTS, FIRST_PRODUCT));
      sitePage.address().should('eq', '/products/fixture-private');
      shelvesPage.leftAt().should('equal', 0);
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

  // cy.press() sends the key through the browser itself, which Cypress cannot do in WebKit.
  it('come to the stop of a shelf that Tab goes into', { browser: '!webkit' }, () => {
    open();
    siteActions.focus(homePage.heroLink('Email me'));
    siteActions.pressTab();
    shelvesPage.shelfLink(PRODUCTS, 'All products').should('have.focus');
    restsAt(SHELF_IDS[PRODUCTS]);
    isOn(PRODUCTS);
  });

  it('rest on a stop after End and after Home', { browser: '!webkit' }, () => {
    open();
    siteActions.focus(sitePage.navLink('About'));
    shelvesActions.pressEnd();
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
    isOn(PHOTOS);
    shelvesActions.pressHome();
    shelvesPage.scrolled().should('equal', 0);
    isOn(PRODUCTS);
  });

  it('open at the shelf that the address names', () => {
    open({ path: '/#side-projects' });
    restsAt(SHELF_IDS[SIDE]);
    isOn(SIDE);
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

  it('are not paged in a window too short for them: no snapping, the wheel left to the browser, and the current shelf following the scroll', () => {
    open({ width: 1280, height: 500 });
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesPage.snapping().should('equal', 'none');
    shelvesActions.notch(1, 1000);
    shelvesPage.wheelsTaken().should('equal', 0);
    siteActions.jumpTo(SHELF_IDS[SIDE]);
    isOn(SIDE);
  });

  // The page's own script alone moves it for the focus where it is paged, to the shelf's stop; where
  // it is not, the deck's script keeps the card's link clear of the bar.
  it('come to their stop for the focus on a card, and no further', () => {
    open();
    deckActions.focusCard(SIDE, FIRST_SIDE);
    restsAt(SHELF_IDS[SIDE]);
    shelvesPage.underTheBar(deckPage.link(SIDE, FIRST_SIDE)).should('be.lessThan', 0);
    // Once the card has turned over, and come to rest, the page is where it was.
    deckPage.faces(SIDE).its(0).should('equal', 'B');
    restsAt(SHELF_IDS[SIDE]);
  });

  it('leave a focused card clear of the bar where the page is not paged', () => {
    open({ width: 1280, height: 500 });
    deckActions.focusCard(SIDE, FIRST_SIDE);
    deckPage.faces(SIDE).its(0).should('equal', 'B');
    shelvesPage.underTheBar(deckPage.link(SIDE, FIRST_SIDE)).should('be.at.most', 0.5);
  });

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
    shelvesPage.movesAsked().should('equal', 0);
    // The same without the window having lost it is a move of the focus, which the page follows.
    shelvesActions.sayFocusIsBack(link(), { windowLeft: false });
    shelvesPage.movesAsked().should('equal', 1);
    restsAt(SHELF_IDS[SIDE]);
  });

  describe('during a move', () => {
    // The page's timers are the test's: a move is over when the test says that its time has passed.
    function openHeld(options: Parameters<typeof open>[0] = {}): void {
      shelvesActions.holdTheTimers();
      open(options);
      shelvesActions.watchMoves();
    }

    // A second notch while the first move is under way, to wait for its end.
    function withOneWaiting(): void {
      shelvesActions.notch(1, 0);
      shelvesActions.notch(1, 1000);
      shelvesPage.movesAsked().should('equal', 1);
    }

    it('make the wheel wait until 60ms after the scroll has ended', { browser: '!webkit' }, () => {
      openHeld();
      shelvesActions.notchAndHearItEnd(1, 0);
      shelvesActions.passTime(59);
      shelvesActions.notch(1, 1000);
      shelvesPage.movesAsked().should('equal', 1);
      shelvesActions.passTime(1);
      shelvesPage.movesAsked().should('equal', 2);
      restsAt(SHELF_IDS[SIDE]);
    });

    it('are over after 1400ms where the end of the scroll is never said', () => {
      openHeld({ withoutScrollEnd: true });
      withOneWaiting();
      restsAt(SHELF_IDS[PRODUCTS]);
      shelvesActions.passTime(1399);
      shelvesPage.movesAsked().should('equal', 1);
      shelvesActions.passTime(1);
      shelvesPage.movesAsked().should('equal', 2);
      restsAt(SHELF_IDS[SIDE]);
    });

    it('forget the wheel that waits when a light is pressed', () => {
      openHeld();
      withOneWaiting();
      shelvesActions.pressLight(PHOTOS);
      restsAt(SHELF_IDS[PHOTOS]);
      shelvesActions.passTime(5000);
      shelvesPage.movesAsked().should('equal', 2);
    });

    it('forget the wheel that waits when the focus is moved', () => {
      openHeld();
      withOneWaiting();
      siteActions.focus(shelvesPage.shelfLink(PHOTOS, 'All photos'));
      restsAt(SHELF_IDS[PHOTOS]);
      shelvesActions.passTime(5000);
      shelvesPage.movesAsked().should('equal', 2);
    });

    it('make no further move on a window that has become too short', () => {
      openHeld();
      withOneWaiting();
      siteActions.resizeTo(1280, 500);
      shelvesPage.root().should('not.have.attr', 'data-paged');
      shelvesActions.passTime(5000);
      shelvesPage.movesAsked().should('equal', 1);
    });

    it('leave nothing waiting, and the wheel free, on a page back from the browser’s cache', () => {
      openHeld();
      withOneWaiting();
      shelvesActions.leaveAndReturnFromTheCache();
      shelvesActions.passTime(5000);
      shelvesPage.movesAsked().should('equal', 1);
      shelvesActions.notch(1, 2000);
      shelvesPage.movesAsked().should('equal', 2);
    });

    it('go back to a shelf that the focus returns to as the page is leaving it', () => {
      openHeld();
      shelvesActions.pressLight(PRODUCTS);
      restsAt(SHELF_IDS[PRODUCTS]);
      shelvesActions.passTime(5000);
      siteActions.focus(shelvesPage.shelfLink(PRODUCTS, 'All products'));
      shelvesActions.focusOneThenAtOnceAnother(
        shelvesPage.shelfLink(SIDE, 'All side projects'),
        shelvesPage.shelfLink(PRODUCTS, 'All products'),
      );
      shelvesPage.movesAsked().should('equal', 3);
      shelvesPage.stop(SHELF_IDS[PRODUCTS]).then((stop) => {
        shelvesPage.lastMove().its('top').should('be.closeTo', stop, 1);
      });
      restsAt(SHELF_IDS[PRODUCTS]);
    });

    // As `Home` does: the browser takes the page away while the move is still taken to be under way.
    it('move again to where a move was bound once the browser has scrolled elsewhere', () => {
      openHeld();
      shelvesActions.notch(1, 0);
      restsAt(SHELF_IDS[PRODUCTS]);
      siteActions.scrollDownTo(0);
      shelvesPage.scrolled().should('equal', 0);
      shelvesActions.pressLight(PRODUCTS);
      shelvesPage.movesAsked().should('equal', 2);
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

  // With motion allowed, as a visitor at rest has it: the next shelf is partly in view and not yet at
  // its full strength.
  describe('at every stop', () => {
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      it(`keep the contrast the site promises in all that is in view, at ${width} by ${height}`, () => {
        deckActions.takeClock();
        open({ width, height });
        for (const id of [TOP, ...Object.values(SHELF_IDS)]) {
          siteActions.jumpTo(id);
          restsAt(id);
          a11yPage.faintWordsInView().should('deep.equal', []);
        }
      });
    }

    it('control: a faint stage is reported', () => {
      open();
      shelvesActions.fadeTheStages();
      siteActions.jumpTo(SHELF_IDS[PRODUCTS]);
      restsAt(SHELF_IDS[PRODUCTS]);
      a11yPage.faintWordsInView().should('not.be.empty');
    });
  });
});
