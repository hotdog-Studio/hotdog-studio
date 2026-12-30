// A page of shelves by the keyboard: the up and down arrows go from entry to entry, the page and the
// focus going along, and Enter opens the entry that the page is on. Tab is in shelves.cy.ts and
// lists.cy.ts, and the arrows on a card of a deck are in deck.cy.ts.
import * as clockActions from '../actions/clock';
import * as deckActions from '../actions/deck';
import * as flightActions from '../actions/flight';
import * as homeActions from '../actions/home';
import * as listActions from '../actions/list-shelves';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
import * as deckPage from '../pages/deck';
import * as flightPage from '../pages/flight';
import * as listPage from '../pages/list-shelves';
import * as polaroidsPage from '../pages/polaroids';
import * as shelvesPage from '../pages/shelves';
import type { ShelfName } from '../pages/shelves';
import * as sitePage from '../pages/site';

const BUILT = 'Built and shipped';
const SIDE = 'Side quests';
const PHOTOS = 'Latest photos';
const { SHELF_IDS } = shelvesPage;
// The card in front of each deck as the page is sent, and how many photos the last shelf has.
const FRONT = { [BUILT]: 'Fixture private project', [SIDE]: 'Fixture public study' } as const;
const PHOTO_COUNT = 3;

const SIDE_QUESTS = [
  'Fixture public study',
  'Fixture sanitized study',
  'Fixture private study',
  'Fixture tool',
  'Fixture live study',
  'Fixture gadget',
  'Fixture script',
] as const;
const LISTS = [
  { path: '/projects', names: ['Fixture private project', 'Fixture app'] },
  { path: '/side-quests', names: SIDE_QUESTS },
  { path: '/photos', names: ['Fixture newer album', 'Fixture older album'] },
] as const;

// The home page with its timers held, so that no deck turns by itself before the test has got to it.
function openHome({ height = 800, path = '/' } = {}): void {
  clockActions.takeClock();
  siteActions.resizeTo(1280, height);
  shelvesActions.visit(path);
  deckPage.deck(BUILT).should('have.attr', 'data-deck-live');
  shelvesPage.currentShelves().should('have.length', 1);
}

// A move is over once a time has passed with the page at rest, and the test holds the time.
function endTheMove(): void {
  siteActions.letThePageComeToRest();
  clockActions.passTime(5000);
}

function openList(path: (typeof LISTS)[number]['path']): void {
  siteActions.resizeTo(1280, 800);
  listActions.visit(path);
  listPage.rest().should('include', { paged: true, together: true, scrolled: 0 });
}

// The page is on this shelf of the home page, and the card that it shows first has the focus.
function isOn(shelf: ShelfName): void {
  shelvesPage.currentShelves().should('deep.equal', [SHELF_IDS[shelf]]);
  if (shelf === PHOTOS) polaroidsPage.link('home', 1).should('have.focus');
  else deckPage.link(shelf, FRONT[shelf]).should('have.focus');
}

// The page is on this entry of a list, all of which is in view, with the ring round it.
function isOnEntry(name: string): void {
  listPage.currentEntry().should('eq', name);
  listPage.focusedShelf().should('eq', name);
  listPage.wholeShelf(name).should('eq', true);
  listPage.outlines(name).should('deep.equal', { shelf: 'solid', link: 'none' });
}

describe('The up and down arrows on a page of shelves', () => {
  // cy.press() sends a key through the browser itself, which Cypress cannot do in WebKit. Left alone,
  // the browser would scroll the page for these.
  describe('of a real keyboard', { browser: '!webkit' }, () => {
    for (const { path, names } of LISTS) {
      it(`go from entry to entry of ${path}, to its end and back to the top`, () => {
        openList(path);
        const [first, ...others] = names;
        for (const name of others) {
          shelvesActions.pressDown();
          isOnEntry(name);
        }
        for (const name of [first, ...others.slice(0, -1)].reverse()) {
          shelvesActions.pressUp();
          isOnEntry(name);
        }
        sitePage.scrolled().should('equal', 0);
      });
    }

    it('go from shelf to shelf of the home page, below its introduction', () => {
      openHome();
      for (const shelf of [BUILT, SIDE, PHOTOS] as const) {
        shelvesActions.pressDown();
        isOn(shelf);
        shelvesPage.offStop(SHELF_IDS[shelf]).should('be.closeTo', 0, 1);
      }
      for (const shelf of [SIDE, BUILT] as const) {
        shelvesActions.pressUp();
        isOn(shelf);
        shelvesPage.offStop(SHELF_IDS[shelf]).should('be.closeTo', 0, 1);
      }
      shelvesActions.pressUp();
      sitePage.scrolled().should('equal', 0);
      isOn(BUILT);
    });
  });

  it('give each of two shelves that share the end of the page its turn', () => {
    openHome({ height: 1300 });
    for (const [key, shelf] of [
      ['ArrowDown', SIDE],
      ['ArrowDown', PHOTOS],
      ['ArrowUp', SIDE],
    ] as const) {
      shelvesActions.tellKey(key);
      isOn(shelf);
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
    }
    shelvesActions.tellKey('ArrowUp');
    isOn(BUILT);
    sitePage.scrolled().should('equal', 0);
  });

  it('add up where the next is pressed before the page is there', () => {
    openHome();
    shelvesActions.tellKeysAtOnce(['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp']);
    isOn(SIDE);
    shelvesPage.offStop(SHELF_IDS[SIDE]).should('be.closeTo', 0, 1);
  });

  // How far it goes for how long is in shelves-fast.cy.ts.
  it('take a key that is held down for themselves, and go on for it no faster than from shelf to shelf', () => {
    openHome();
    shelvesActions.tellKey('ArrowDown');
    for (let told = 0; told < 3; told += 1) {
      shelvesActions.tellKey('ArrowDown', { repeat: true });
      deckPage.keyWasLeftToTheBrowser().should('eq', false);
    }
    isOn(BUILT);
  });

  it('are left to the browser with a modifier held, and on a page that is not paged', () => {
    openHome();
    for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey'] as const) {
      shelvesActions.tellKey('ArrowDown', { [modifier]: true });
      deckPage.keyWasLeftToTheBrowser().should('eq', true);
    }
    siteActions.resizeTo(1280, 450);
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesActions.tellKey('ArrowDown');
    deckPage.keyWasLeftToTheBrowser().should('eq', true);
    sitePage.scrolled().should('equal', 0);
  });
});

describe('Enter on a page of shelves', () => {
  it('opens the entry that the page is on, with nothing focused', () => {
    openList('/side-quests');
    shelvesActions.notch(1, 1000);
    listPage.currentEntry().should('eq', 'Fixture sanitized study');
    shelvesActions.tellKey('Enter');
    sitePage.address().should('eq', '/side-quests/fixture-sanitized');
  });

  it('opens the first entry at the top of a page not paged', () => {
    siteActions.resizeTo(1280, 450);
    listActions.visit('/projects');
    listPage.currentEntry().should('eq', 'Fixture private project');
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesActions.tellKey('Enter');
    sitePage.address().should('eq', '/projects/fixture-private');
  });

  // The light gives the shelf itself the focus, which is no link.
  it('opens the entry that a light led to', () => {
    openList('/side-quests');
    listActions.followLight('Fixture tool');
    listPage.currentEntry().should('eq', 'Fixture tool');
    shelvesActions.tellKey('Enter');
    sitePage.address().should('eq', '/side-quests/fixture-tool');
  });

  it('opens the entry that the arrows led to', { browser: '!webkit' }, () => {
    openList('/projects');
    shelvesActions.pressDown();
    isOnEntry('Fixture app');
    siteActions.pressEnter();
    sitePage.address().should('eq', '/projects/fixture-app');
  });

  it('opens the entry that the page is on, and not one that has the focus and has gone out of view', () => {
    openList('/side-quests');
    listActions.focusEntry('Fixture public study');
    // The page follows the focus a frame later.
    shelvesActions.letFramesPass();
    shelvesActions.notch(1, 1000);
    listPage.currentEntry().should('eq', 'Fixture sanitized study');
    listPage.focusedShelf().should('eq', 'Fixture public study');
    shelvesActions.tellKey('Enter');
    sitePage.address().should('eq', '/side-quests/fixture-sanitized');
  });

  it('is left to a link that has the focus, in the header or in the shelf that the page is on', () => {
    openList('/projects');
    siteActions.focus(sitePage.navLink('About'));
    shelvesActions.tellKey('Enter');
    deckPage.keyWasLeftToTheBrowser().should('eq', true);
    listActions.focusEntry('Fixture app');
    listPage.currentEntry().should('eq', 'Fixture app');
    shelvesActions.tellKey('Enter');
    deckPage.keyWasLeftToTheBrowser().should('eq', true);
  });

  // The ring is what the visitor sees, though not all of its shelf is in view.
  it('is left to a link that has the focus and is in view, with the page on another entry', () => {
    openList('/side-quests');
    listActions.focusEntry('Fixture sanitized study');
    listPage.currentEntry().should('eq', 'Fixture sanitized study');
    shelvesActions.notch(-1, 1000);
    listPage.currentEntry().should('eq', 'Fixture public study');
    listPage.focusedShelf().should('eq', 'Fixture sanitized study');
    shelvesActions.tellKey('Enter');
    deckPage.keyWasLeftToTheBrowser().should('eq', true);
  });

  it('is left to such a link on a page not paged, where the focus leads the page to no entry', () => {
    // Room for one entry and the title of the next.
    siteActions.resizeTo(1280, 480);
    listActions.visit('/side-quests');
    shelvesPage.root().should('not.have.attr', 'data-paged');
    siteActions.focusWhereItLies(listPage.entryLink('Fixture private study'), 330);
    listPage.currentEntry().should('eq', 'Fixture sanitized study');
    listPage.focusedShelf().should('eq', 'Fixture private study');
    shelvesActions.tellKey('Enter');
    deckPage.keyWasLeftToTheBrowser().should('eq', true);
  });

  // A key held down on the page before goes on being pressed on this one.
  it('is left to the browser with a modifier, and while it is held down', () => {
    openList('/projects');
    for (const held of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey', 'repeat'] as const) {
      shelvesActions.tellKey('Enter', { [held]: true });
      deckPage.keyWasLeftToTheBrowser().should('eq', true);
    }
    sitePage.address().should('eq', '/projects');
  });

  it('pressed on the way to an entry, sends its cartridge from where the page comes to rest', () => {
    clockActions.takeClock();
    flightActions.holdTheFlights();
    openList('/side-quests');
    shelvesActions.notch(1, 1000);
    shelvesActions.tellKey('Enter');
    flightPage.marks().its('cards').should('deep.equal', ['/side-quests/fixture-sanitized']);
    listPage.wholeShelf('Fixture sanitized study').should('eq', true);
    // Which is where Back finds the page. Firefox keeps a place to a fraction of a pixel.
    flightPage.position().then(({ scrollY }) => {
      flightPage.historyState().its('plugScroll').should('be.closeTo', scrollY, 1);
    });
  });

  it('pressed while the page glides on for a wheel turned fast, does so too', () => {
    clockActions.takeClock();
    flightActions.holdTheFlights();
    openList('/side-quests');
    shelvesActions.turnFast(10);
    shelvesActions.tellKey('Enter');
    flightPage.marks().its('cards').should('deep.equal', ['/side-quests/fixture-gadget']);
    siteActions.letThePageComeToRest();
    listPage.wholeShelf('Fixture gadget').should('eq', true);
    shelvesPage.root().should('not.have.attr', 'data-gliding');
    flightPage.position().then(({ scrollY }) => {
      flightPage.historyState().its('plugScroll').should('be.closeTo', scrollY, 1);
    });
  });

  it('sends the cartridge in front of a deck to the slot, as a click does', () => {
    flightActions.holdTheFlights();
    openHome({ path: '/#side-quests' });
    shelvesPage.currentShelves().should('deep.equal', [SHELF_IDS[SIDE]]);
    shelvesActions.tellKey('Enter');
    flightPage.marks().should('deep.equal', {
      stages: ['side-quests'],
      cards: ['/side-quests/fixture-public'],
      flying: ['out'],
      returning: false,
    });
  });
});

describe('The left and right arrows on the home page', () => {
  it('turn the deck that the page is on, with nothing focused', () => {
    openHome();
    shelvesActions.tellKey('ArrowRight');
    deckPage.keyWasLeftToTheBrowser().should('eq', false);
    deckPage.link(BUILT, 'Fixture app').should('have.focus');
    deckPage.frontName(BUILT).should('eq', 'Fixture app');
  });

  it('go along the latest photos, round both ends', () => {
    openHome({ path: '/#latest-photos' });
    siteActions.focus(polaroidsPage.link('home', 1));
    for (const [key, position] of [
      ['ArrowRight', 2],
      ['ArrowLeft', 1],
      ['ArrowLeft', PHOTO_COUNT],
      ['ArrowRight', 1],
    ] as const) {
      shelvesActions.tellKey(key);
      polaroidsPage.link('home', position).should('have.focus');
    }
  });

  it('pass over the photos that a narrow window leaves out', () => {
    siteActions.resizeTo(600, 800);
    homeActions.visitWithSixLatestPhotos();
    siteActions.focus(polaroidsPage.link('home', 1));
    for (const [key, position] of [
      ['ArrowLeft', 4],
      ['ArrowRight', 1],
    ] as const) {
      shelvesActions.tellKey(key);
      polaroidsPage.link('home', position).should('have.focus');
    }
  });

  // The focus stays where it was as the page goes on without it.
  for (const [what, take] of [
    ['a card', () => shelvesActions.tellKey('ArrowDown')],
    ['its light', () => flightActions.activateLight(SHELF_IDS[BUILT])],
  ] as const) {
    it(`go along the shelf that the page is on, and not one it has left, which ${what} led to`, () => {
      openHome();
      take();
      shelvesPage.offStop(SHELF_IDS[BUILT]).should('be.closeTo', 0, 1);
      endTheMove();
      siteActions.scrollToEnd();
      shelvesPage.currentShelves().should('deep.equal', [SHELF_IDS[PHOTOS]]);
      shelvesActions.tellKey('ArrowRight');
      polaroidsPage.link('home', 2).should('have.focus');
      shelvesPage.currentShelves().should('deep.equal', [SHELF_IDS[PHOTOS]]);
    });
  }

  it('go on from a card that has only just taken the focus, before the page has followed it', () => {
    openHome();
    shelvesActions.focusAndTellKey(polaroidsPage.link('home', 1), 'ArrowRight');
    polaroidsPage.link('home', 2).should('have.focus');
    deckPage.frontName(BUILT).should('eq', FRONT[BUILT]);
  });

  it('are left to the browser on a link of a shelf that is no card', () => {
    openHome();
    siteActions.focus(shelvesPage.shelfLink(BUILT, 'All projects'));
    shelvesPage.offStop(SHELF_IDS[BUILT]).should('be.closeTo', 0, 1);
    shelvesActions.tellKey('ArrowRight');
    deckPage.keyWasLeftToTheBrowser().should('eq', true);
    deckPage.frontName(BUILT).should('eq', FRONT[BUILT]);
  });

  it('are left to the browser, to move about a page that a pinch has enlarged, unless a card has the focus', () => {
    openHome();
    shelvesActions.enlargeWithAPinch();
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesActions.tellKey('ArrowRight');
    deckPage.keyWasLeftToTheBrowser().should('eq', true);
    deckPage.frontName(BUILT).should('eq', FRONT[BUILT]);
    deckActions.focusCard(BUILT, FRONT[BUILT]);
    shelvesActions.tellKey('ArrowRight');
    deckPage.keyWasLeftToTheBrowser().should('eq', false);
    deckPage.link(BUILT, 'Fixture app').should('have.focus');
  });
});
