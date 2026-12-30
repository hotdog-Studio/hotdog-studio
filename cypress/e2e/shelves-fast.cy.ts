// A page of shelves scrolled fast: a wheel that is turned fast, a hard swipe on a trackpad and an arrow
// that is held down go past several entries. The page then glides on at the speed it has, and does not
// stop at each. One notch, or one press, at a time is in shelves.cy.ts and shelves-by-key.cy.ts.
import * as chromeActions from '../actions/chrome';
import * as clockActions from '../actions/clock';
import * as fingerActions from '../actions/finger';
import * as listActions from '../actions/list-shelves';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
import * as listPage from '../pages/list-shelves';
import * as shelvesPage from '../pages/shelves';
import * as sitePage from '../pages/site';

const ENTRIES = [
  'Fixture public study',
  'Fixture sanitized study',
  'Fixture private study',
  'Fixture tool',
  'Fixture live study',
  'Fixture gadget',
  'Fixture script',
] as const;
type Nth = 1 | 2 | 3 | 4 | 5 | 6 | 7;

function open(): void {
  siteActions.resizeTo(1280, 800);
  listActions.visit('/side-quests');
  listPage.rest().should('include', { paged: true, together: true, scrolled: 0 });
}

// The page has come to rest on this entry, and snaps to its stops again.
function restsOn(nth: Nth): void {
  siteActions.letThePageComeToRest();
  listPage.currentEntry().should('eq', ENTRIES[nth - 1]);
  listPage.wholeShelf(ENTRIES[nth - 1] ?? '').should('eq', true);
  shelvesPage.root().should('not.have.attr', 'data-gliding');
  shelvesPage.snapping().should('equal', 'y mandatory');
}

describe('A page of shelves', () => {
  // As a finger turns a wheel that is in no hurry.
  it('goes one entry on for four notches 40ms apart', () => {
    open();
    shelvesActions.notches(4, 40);
    restsOn(2);
  });

  it('goes an entry further for every two notches that follow the first fast, down and back up', () => {
    open();
    shelvesActions.notches(4, 25);
    restsOn(3);
    shelvesActions.notches(2, 25, { from: 1000 });
    restsOn(4);
    shelvesActions.notches(7, 25, { way: -1, from: 2000 });
    restsOn(1);
    sitePage.scrolled().should('equal', 0);
  });

  it('goes one on for each of three notches made apart, though it is on its way for the first', () => {
    open();
    shelvesActions.notches(3, 200);
    restsOn(4);
  });

  it('goes one entry on for a swipe on a trackpad, and several for a hard one', () => {
    open();
    shelvesActions.swipeOnATrackpad(40);
    restsOn(2);
    shelvesActions.swipeOnATrackpad(150, 5000);
    restsOn(6);
  });

  // The goal moves on while the page is under way, again and again.
  it('glides to the entry that a wheel leads to, with no step back on the way', () => {
    open();
    shelvesActions.noteTheWay();
    shelvesActions.turnFast(10);
    restsOn(6);
    shelvesPage.furthestBack().should('be.at.most', 1);
  });

  // From the browser's own scroll, of which Firefox does not tell the page in every frame.
  it('goes on with no stop for a notch that comes on the way', () => {
    open();
    shelvesActions.notchAndAnother('on the way');
    restsOn(3);
    shelvesPage.firstStepOfAGlide().should('be.at.least', 3);
  });

  // The page waits a little to be sure that its move is over, and with its timers held for good.
  it('sets off from standstill for a notch that comes once it has arrived', () => {
    clockActions.takeClock();
    open();
    shelvesActions.notchAndAnother('at rest');
    restsOn(3);
    shelvesPage.firstStepOfAGlide().should('be.closeTo', 0, 1);
  });

  it('turns round for a notch the other way', () => {
    open();
    shelvesActions.turnFast(8);
    shelvesActions.notch(-1, 1000);
    restsOn(4);
  });

  it('goes on from entry to entry while an arrow is held down, and takes the focus along', () => {
    open();
    shelvesActions.holdKey('ArrowDown', 900);
    restsOn(5);
    listPage.focusedShelf().should('eq', ENTRIES[4]);
    shelvesActions.tellKey('ArrowUp');
    restsOn(4);
    listPage.focusedShelf().should('eq', ENTRIES[3]);
  });

  it('is taken elsewhere on the way by a light, and by the focus', () => {
    open();
    shelvesActions.turnFast(10);
    listActions.followLight(ENTRIES[2]);
    restsOn(3);
    shelvesActions.turnFastAndAsThePageGlides(4, 'focus', listPage.entryLink(ENTRIES[0]));
    restsOn(1);
  });

  // The browser scrolls the page for these two itself. cy.press() sends a key through the browser,
  // which Cypress cannot do in WebKit.
  it('is left to the browser on the way for Home and for End', { browser: '!webkit' }, () => {
    open();
    shelvesActions.turnFast(10);
    shelvesActions.pressHome();
    restsOn(1);
    sitePage.scrolled().should('equal', 0);
    shelvesActions.turnFast(4);
    shelvesActions.pressEnd();
    restsOn(7);
    shelvesPage.offEnd().should('be.closeTo', 0, 1);
  });

  it('stops on the way in a window that has become too short to be moved through by shelves', () => {
    open();
    shelvesActions.turnFast(10);
    siteActions.resizeTo(1280, 450);
    siteActions.letThePageComeToRest();
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesPage.root().should('not.have.attr', 'data-gliding');
    shelvesPage.snapping().should('equal', 'none');
  });

  it('is not on its way any more when it is back from the browser’s cache', () => {
    open();
    shelvesActions.turnFast(10);
    shelvesActions.leaveAndReturnFromTheCache();
    shelvesPage.root().should('not.have.attr', 'data-gliding');
    siteActions.letThePageComeToRest();
    listPage.currentEntry().then((name) => {
      shelvesActions.notch(1, 5000);
      siteActions.letThePageComeToRest();
      listPage.currentEntry().should('eq', ENTRIES[ENTRIES.findIndex((one) => one === name) + 1]);
    });
  });

  // Only Chrome can be asked for reduced motion.
  describe('with reduced motion wanted', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('is at once where a wheel that is turned fast leads', () => {
      chromeActions.showIn('light');
      open();
      shelvesActions.watchMoves();
      shelvesActions.notches(6, 25);
      shelvesPage.lastMove().its('behavior').should('equal', 'auto');
      restsOn(4);
    });
  });

  // A browser by itself fetches what is some three rows ahead, and empty cartridges would come by.
  it('has the pictures of the entries that a fast hand can bring next, and leaves the rest', () => {
    const from = (first: number): number[] =>
      Array.from({ length: 29 - first }, (_, index) => first + index);
    siteActions.resizeTo(1280, 800);
    fingerActions.visit('/side-quests', { count: 29 });
    shelvesPage.shelvesWithLatePictures().should('deep.equal', from(9));
    shelvesActions.notches(6, 25);
    siteActions.letThePageComeToRest();
    shelvesPage.shelvesWithLatePictures().should('deep.equal', from(12));
  });
});
