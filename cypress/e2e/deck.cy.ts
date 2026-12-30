import * as chromeActions from '../actions/chrome';
import * as clockActions from '../actions/clock';
import * as deckActions from '../actions/deck';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
import * as deckPage from '../pages/deck';
import * as shelvesPage from '../pages/shelves';
import * as sitePage from '../pages/site';

const PROJECTS = 'Built and shipped';
const SIDE = 'Side quests';

const FIRST = 'Fixture public study';
const SECOND = 'Fixture sanitized study';
const THIRD = 'Fixture private study';
const GADGET = 'Fixture gadget';
const LAST = 'Fixture script';
const NAMES = [FIRST, SECOND, THIRD, 'Fixture tool', 'Fixture live study', GADGET, LAST];
const AT_THE_START = ['0', '1', '2', 'out', 'out', '-2', '-1'];
const ONE_ON = ['-1', '0', '1', '2', 'out', 'out', '-2'];
const ONE_BACK = ['1', '2', 'out', 'out', '-2', '-1', '0'];

const AT_TWO = ['-2', '-1', '0', '1', '2', 'out', 'out'];

// The home page, once the decks' script has run. Its timers are the test's, so that no deck makes its
// one turn by itself in the middle of a test that does not ask for it.
function open(): void {
  clockActions.takeClock();
  shelvesActions.visit('/');
  deckPage.deck(PROJECTS).should('have.attr', 'data-deck-live');
  deckPage.deck(SIDE).should('have.attr', 'data-deck-live');
}

// Waits for the page to say that all of a deck's shelf is in view, and that it is the one the page
// is on.
function seen(deck: typeof PROJECTS | typeof SIDE): void {
  shelvesPage
    .lastShelfChange()
    .should('deep.equal', { id: shelvesPage.SHELF_IDS[deck], whole: true });
}

// Brings the page to a deck's shelf, as a link to it does: a phone has no rail.
function bring(deck: typeof PROJECTS | typeof SIDE): void {
  siteActions.jumpTo(shelvesPage.SHELF_IDS[deck]);
  seen(deck);
}

// Each part of a cartridge stands where it stands on the other face, and is its size, within a pixel.
function expectOneSize(apart: Record<'title' | 'facts' | 'height' | 'width', number>): void {
  expect(apart.title, 'between the titles').to.be.at.most(1);
  expect(apart.facts, 'between the lines of facts').to.be.at.most(1);
  expect(apart.height, 'between the heights of the boxes').to.be.at.most(1);
  expect(apart.width, 'between their widths').to.be.at.most(1);
}

describe('Card decks', () => {
  it('start with the first card in front, with no button, and nothing said', () => {
    open();
    for (const deck of [PROJECTS, SIDE] as const) {
      deckPage.controls(deck).should('have.length', 0);
      deckPage.status(deck).should('eq', '');
    }
    deckPage.positions(PROJECTS).should('deep.equal', ['0', '1']);
    deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
  });

  it('bring a card behind to the front for a click on it, staying on the page, and open the front one', () => {
    open();
    deckActions.clickCardBehind(PROJECTS, 'Fixture app');
    deckPage.frontName(PROJECTS).should('eq', 'Fixture app');
    deckPage.status(PROJECTS).should('eq', 'Card 2 of 2: Fixture app');
    deckActions.clickCardBehind(SIDE, LAST);
    deckPage.frontName(SIDE).should('eq', LAST);
    deckPage.status(SIDE).should('eq', 'Card 7 of 7: Fixture script');
    sitePage.address().should('eq', '/');
    deckActions.clickCard(PROJECTS, 'Fixture app');
    // The cartridge goes to the slot first, and the link is followed from a timer, which is the test's.
    clockActions.passTime(10_000);
    sitePage.address().should('eq', '/projects/fixture-app');
  });

  // So the card with the ring stays the one in front, which is what the keys are for.
  it('take the focus along to the front for a click or a swipe, where one of their cards has it, saying nothing', () => {
    open();
    deckActions.focusCard(SIDE, FIRST);
    deckActions.clickCardBehind(SIDE, SECOND);
    deckPage.frontName(SIDE).should('eq', SECOND);
    deckPage.link(SIDE, SECOND).should('have.focus');
    deckActions.swipeOn(SIDE);
    deckPage.frontName(SIDE).should('eq', THIRD);
    deckPage.link(SIDE, THIRD).should('have.focus');
    deckPage.status(SIDE).should('eq', '');
    // A card of another deck keeps it. The page sees a frame later whether what has the focus is in view,
    // and would come back for it if it had been scrolled away by then.
    siteActions.letThePageComeToRest();
    deckActions.swipeOn(PROJECTS);
    deckPage.frontName(PROJECTS).should('eq', 'Fixture app');
    deckPage.link(SIDE, THIRD).should('have.focus');
  });

  it('leave a click that no pointer made to the link it is on, on a card behind too', () => {
    open();
    deckActions.activateLink(SIDE, LAST);
    clockActions.passTime(10_000);
    sitePage.address().should('eq', '/side-quests/fixture-script');
  });

  it(
    'bring a card behind to the front when Tab reaches it, saying nothing',
    { browser: '!webkit' },
    () => {
      open();
      deckActions.focusCard(SIDE, FIRST);
      siteActions.pressTab();
      deckPage.link(SIDE, SECOND).should('have.focus');
      deckPage.positions(SIDE).should('deep.equal', ONE_ON);
      deckPage.status(SIDE).should('eq', '');
      // The ring is round the whole cartridge.
      deckPage.ringStyle(SIDE, SECOND).should('eq', 'solid');
      deckPage.ringStyle(SIDE, FIRST).should('eq', 'none');
    },
  );

  it('bring even a card that is out of sight to the front when it takes the focus, leaving the status as it was', () => {
    open();
    deckActions.swipeOn(SIDE);
    deckPage.status(SIDE).should('eq', 'Card 2 of 7: Fixture sanitized study');
    deckActions.focusCard(SIDE, 'Fixture live study');
    deckPage.frontName(SIDE).should('eq', 'Fixture live study');
    deckPage.status(SIDE).should('eq', 'Card 2 of 7: Fixture sanitized study');
  });

  it('turn for a touch drag across the cards, on for a drag to the left and back for one to the right, round both ends, saying which card is in front', () => {
    open();
    deckActions.drag(SIDE, FIRST, { x: 120 });
    deckPage.positions(SIDE).should('deep.equal', ONE_BACK);
    deckPage.status(SIDE).should('eq', 'Card 7 of 7: Fixture script');
    deckActions.drag(SIDE, LAST, { x: -120 }, { pointerType: 'pen' });
    deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
    deckPage.status(SIDE).should('eq', 'Card 1 of 7: Fixture public study');
    deckActions.swipeOn(PROJECTS);
    deckPage.frontName(PROJECTS).should('eq', 'Fixture app');
    deckPage.status(PROJECTS).should('eq', 'Card 2 of 2: Fixture app');
    deckActions.swipeOn(PROJECTS);
    deckPage.frontName(PROJECTS).should('eq', 'Fixture private project');
    // Each deck turns by itself alone, and a turn moves no card in the page.
    deckPage.status(SIDE).should('eq', 'Card 1 of 7: Fixture public study');
    deckPage.cardNames(SIDE).should('deep.equal', NAMES);
  });

  it('turn nothing for a short drag, one down the page, one with a mouse or one the browser takes over', () => {
    open();
    deckActions.drag(SIDE, FIRST, { x: -39 });
    deckActions.drag(SIDE, FIRST, { x: -80, y: 200 });
    deckActions.drag(SIDE, FIRST, { x: -120 }, { pointerType: 'mouse' });
    deckActions.drag(SIDE, FIRST, { x: -120 }, { takenOver: true });
    deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
    deckPage.status(SIDE).should('eq', '');
  });

  it('cancel the click that may follow a drag, and no other', () => {
    open();
    deckActions.drag(SIDE, FIRST, { x: -120 });
    deckActions.tapLink(SIDE, FIRST);
    deckPage.tapWasLeftToTheBrowser().should('eq', false);
    deckActions.drag(SIDE, SECOND, { x: -120 });
    // On a card behind, a click that got through would turn the deck back to it.
    deckActions.tapCard(SIDE, FIRST);
    deckPage.tapWasLeftToTheBrowser().should('eq', false);
    deckPage.frontName(SIDE).should('eq', THIRD);
    // The one after that is the visitor's own, and so is one that follows a drag too short to turn.
    deckActions.tapLink(SIDE, THIRD);
    deckPage.tapWasLeftToTheBrowser().should('eq', true);
    deckActions.drag(SIDE, THIRD, { x: -10 });
    deckActions.tapLink(SIDE, THIRD);
    deckPage.tapWasLeftToTheBrowser().should('eq', true);
  });

  describe('by itself', () => {
    afterEach(() => shelvesActions.moveThePointerAway());

    // By its light, which gives the shelf itself the focus: that is nobody at the deck.
    it('turns once, 900ms after its shelf is the current one and whole, saying nothing, and not again while the page stays', () => {
      siteActions.resizeTo(1280, 800);
      open();
      shelvesActions.pressLight(SIDE);
      seen(SIDE);
      clockActions.passTime(899);
      deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
      clockActions.passTime(1);
      deckPage.positions(SIDE).should('deep.equal', ONE_ON);
      deckPage.status(SIDE).should('eq', '');
      clockActions.passTime(60_000);
      deckPage.positions(SIDE).should('deep.equal', ONE_ON);
      deckPage.positions(PROJECTS).should('deep.equal', ['0', '1']);
    });

    // The shelf after it shares the end of the page with it in a window as tall as this.
    it('turns once for a notch of the wheel that takes the page to its end, where the last two shelves rest', () => {
      siteActions.resizeTo(1280, 1300);
      open();
      shelvesActions.notch(1, 1000);
      siteActions.letThePageComeToRest();
      shelvesPage.offEnd().should('be.closeTo', 0, 1);
      seen(SIDE);
      clockActions.passTime(899);
      deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
      clockActions.passTime(1);
      deckPage.positions(SIDE).should('deep.equal', ONE_ON);
      deckPage.positions(PROJECTS).should('deep.equal', ['0', '1']);
    });

    it('turns once more when the page has been on another shelf and come back', () => {
      open();
      bring(SIDE);
      clockActions.passTime(900);
      deckPage.positions(SIDE).should('deep.equal', ONE_ON);
      bring(PROJECTS);
      clockActions.passTime(900);
      deckPage.positions(PROJECTS).should('deep.equal', ['1', '0']);
      bring(SIDE);
      clockActions.passTime(900);
      deckPage.positions(SIDE).should('deep.equal', AT_TWO);
    });

    // At the top the first shelf is the current one, and only part of it is in view.
    it('does not turn while only part of its shelf is in view', () => {
      siteActions.resizeTo(1280, 800);
      open();
      shelvesPage.lastShelfChange().should('deep.equal', { id: 'built-and-shipped', whole: false });
      clockActions.passTime(60_000);
      deckPage.positions(PROJECTS).should('deep.equal', ['0', '1']);
      deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
    });

    it('does not turn with the focus on one of its cards', () => {
      open();
      bring(SIDE);
      deckActions.focusCard(SIDE, FIRST);
      clockActions.passTime(900);
      deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
    });

    it('does not turn a deck that the visitor has turned in the meantime', () => {
      open();
      bring(SIDE);
      deckActions.swipeOn(SIDE);
      clockActions.passTime(900);
      deckPage.positions(SIDE).should('deep.equal', ONE_ON);
    });

    // Only Chrome can be given a real pointer.
    it(
      'does not turn with the pointer over it, and does once the page has been away and back without',
      { browser: { family: 'chromium' } },
      () => {
        open();
        bring(SIDE);
        shelvesActions.moveThePointerOver(deckPage.card(SIDE, FIRST));
        clockActions.passTime(900);
        deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
        shelvesActions.moveThePointerAway();
        bring(PROJECTS);
        bring(SIDE);
        clockActions.passTime(900);
        deckPage.positions(SIDE).should('deep.equal', ONE_ON);
      },
    );
  });

  describe('with the arrow keys', () => {
    it('move the focus along the cards, round both ends, the deck following and saying nothing', () => {
      open();
      deckActions.focusCard(SIDE, FIRST);
      for (const [from, key, to, positions] of [
        [FIRST, 'ArrowRight', SECOND, ONE_ON],
        [SECOND, 'ArrowLeft', FIRST, AT_THE_START],
        [FIRST, 'ArrowLeft', LAST, ONE_BACK],
        [LAST, 'ArrowRight', FIRST, AT_THE_START],
      ] as const) {
        deckActions.pressArrow(deckPage.link(SIDE, from), key);
        deckPage.keyWasLeftToTheBrowser().should('eq', false);
        deckPage.link(SIDE, to).should('have.focus');
        deckPage.positions(SIDE).should('deep.equal', positions);
      }
      deckPage.status(SIDE).should('eq', '');
      deckPage.positions(PROJECTS).should('deep.equal', ['0', '1']);
    });

    // cy.press() sends the key through the browser itself, which Cypress cannot do in WebKit.
    it('move the focus for a real keyboard', { browser: '!webkit' }, () => {
      open();
      deckActions.focusCard(SIDE, FIRST);
      siteActions.pressRight();
      siteActions.pressRight();
      deckPage.link(SIDE, THIRD).should('have.focus');
      deckPage.frontName(SIDE).should('eq', THIRD);
      siteActions.pressLeft();
      deckPage.link(SIDE, SECOND).should('have.focus');
      deckPage.frontName(SIDE).should('eq', SECOND);
      deckPage.status(SIDE).should('eq', '');
    });

    for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey'] as const) {
      it(`are left to the browser with ${modifier.replace('Key', '')} held`, () => {
        open();
        deckActions.focusCard(SIDE, FIRST);
        deckActions.pressArrow(deckPage.link(SIDE, FIRST), 'ArrowRight', { [modifier]: true });
        deckPage.keyWasLeftToTheBrowser().should('eq', true);
        deckPage.link(SIDE, FIRST).should('have.focus');
        deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
      });
    }

    it('are left to the browser with the focus outside a deck', () => {
      open();
      siteActions.focus(sitePage.navLink('About'));
      deckActions.pressArrow(sitePage.navLink('About'), 'ArrowRight');
      deckPage.keyWasLeftToTheBrowser().should('eq', true);
      deckPage.positions(PROJECTS).should('deep.equal', ['0', '1']);
      deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
      sitePage.navLink('About').should('have.focus');
    });
  });

  describe('with cartridges of two faces', () => {
    it('show the B side of the front one and the A side of the others, and again after a turn', () => {
      open();
      deckPage.faces(PROJECTS).should('deep.equal', ['B', 'A']);
      deckActions.swipeOn(PROJECTS);
      deckPage.faces(PROJECTS).should('deep.equal', ['A', 'B']);
      deckPage.faces(SIDE).should('deep.equal', ['B', 'A', 'A', 'A', 'A', 'A', 'A']);
      // The next one has no picture, so one face.
      deckActions.swipeOn(SIDE);
      deckPage.faces(SIDE).should('deep.equal', ['A', 'A', 'A', 'A', 'A', 'A', 'A']);
      deckActions.swipeBack(SIDE);
      deckActions.swipeBack(SIDE);
      deckPage.faces(SIDE).should('deep.equal', ['A', 'A', 'A', 'A', 'A', 'A', 'B']);
    });

    it('show a description on the front one alone, but for a cartridge with no picture', () => {
      open();
      deckPage.cardPictures(SIDE, SECOND).should('have.length', 0);
      deckPage.cardPictures(SIDE, LAST).should('have.length', 1);
      // At the side, the one with a picture shows its picture.
      deckPage.descriptionShows(SIDE, LAST).should('eq', false);
      deckPage.descriptionShows(SIDE, SECOND).should('eq', true);
      deckActions.swipeOn(SIDE);
      deckPage.frontName(SIDE).should('eq', SECOND);
      deckPage.descriptionShows(SIDE, SECOND).should('eq', true);
      deckActions.swipeBack(SIDE);
      deckActions.swipeBack(SIDE);
      deckPage.descriptionShows(SIDE, SECOND).should('eq', true);
      deckPage.descriptionShows(SIDE, LAST).should('eq', true);
    });

    it('bring the front picture up behind them, and draw none for a card without one', () => {
      open();
      deckPage.frontPicture(PROJECTS).then((first) => {
        deckPage.pictureBehind(PROJECTS).should('eq', first);
        deckActions.swipeOn(PROJECTS);
        deckPage.frontName(PROJECTS).should('eq', 'Fixture app');
        deckPage.pictureBehind(PROJECTS).should('not.eq', first).and('not.eq', '');
      });
      deckPage.pictureBehind(SIDE).should('not.eq', '');
      deckActions.swipeOn(SIDE);
      deckPage.pictureBehind(SIDE).should('eq', '');
      deckActions.swipeBack(SIDE);
      deckActions.swipeBack(SIDE);
      deckPage.frontPicture(SIDE).then((cover) => {
        expect(cover).not.to.equal('');
        deckPage.pictureBehind(SIDE).should('eq', cover);
      });
    });

    it('keep each backdrop where its card is', () => {
      open();
      deckPage.backdropPositions(PROJECTS).should('deep.equal', ['0', '1']);
      deckPage.backdropPositions(SIDE).should('deep.equal', AT_THE_START);
      deckActions.swipeBack(SIDE);
      deckPage.backdropPositions(SIDE).should('deep.equal', ONE_BACK);
      deckActions.swipeOn(SIDE);
      deckActions.swipeOn(SIDE);
      deckPage.backdropPositions(SIDE).should('deep.equal', ONE_ON);
      deckActions.swipeOn(PROJECTS);
      deckPage.backdropPositions(PROJECTS).should('deep.equal', ['1', '0']);
    });

    for (const width of [1280, 390, 320]) {
      it(`fill the whole stage with the front picture, cut to it, at ${width} wide`, () => {
        siteActions.resizeTo(width, 800);
        open();
        for (const deck of [PROJECTS, SIDE] as const) {
          deckPage.leftFreeBehind(deck).should(({ across, down, fit }) => {
            // The stage's own line, on either side.
            expect(across, 'free beside the picture').to.be.closeTo(0, 2.5);
            expect(down, 'free under the picture').to.be.closeTo(0, 2.5);
            expect(fit).to.equal('cover');
          });
        }
      });
    }

    // The browser then draws the file it already has, larger: a backdrop costs no download.
    it('ask for the same files behind the cartridges as on them', () => {
      open();
      for (const name of [PROJECTS, SIDE] as const) {
        deckPage.cardPictureRequests(name).then((requests) => {
          expect(requests.some((request) => request !== '')).to.equal(true);
          deckPage.backdropPictureRequests(name).should('deep.equal', requests);
        });
      }
    });

    // The link covers the whole cartridge, whichever face is showing.
    it('open the front one for a click anywhere on it', () => {
      open();
      for (const name of [PROJECTS, SIDE] as const) {
        deckActions.scrollTo(name);
        deckPage.frontShareOnItsLink(name).should('eq', 1);
        deckActions.swipeOn(name);
        deckActions.scrollTo(name);
        deckPage.frontShareOnItsLink(name).should('eq', 1);
      }
    });

    it('turn over the card of a deck of one too, which the arrow keys leave as it is', () => {
      clockActions.takeClock();
      deckActions.visitWithOneProject();
      deckPage.positions(PROJECTS).should('deep.equal', ['0']);
      deckPage.faces(PROJECTS).should('deep.equal', ['B']);
      deckActions.focusCard(PROJECTS, 'Fixture private project');
      deckActions.pressArrow(deckPage.link(PROJECTS, 'Fixture private project'), 'ArrowRight');
      deckPage.keyWasLeftToTheBrowser().should('eq', true);
    });

    for (const width of [1280, 390, 320]) {
      it(`have the title, and the box over it, at one height on both faces, at ${width} wide`, () => {
        siteActions.resizeTo(width, 800);
        open();
        for (const deck of [PROJECTS, SIDE] as const) {
          deckPage.betweenTheFaces(deck).should((cards) => {
            expect(cards).to.have.length.greaterThan(1);
            for (const apart of cards) expectOneSize(apart);
          });
        }
      });
    }

    for (const width of [1280, 390, 320]) {
      it(`grow the picture’s box with a description that needs more room, at ${width} wide`, () => {
        siteActions.resizeTo(width, 800);
        open();
        deckActions.lengthenDescription(SIDE, LAST);
        deckPage.boxShape(SIDE, LAST).should(({ picture, shape }) => {
          expect(picture, 'the picture’s box').to.be.greaterThan(shape + 40);
        });
        deckPage.betweenTheFaces(SIDE).should((cards) => {
          for (const apart of cards) expectOneSize(apart);
        });
      });
    }
  });

  describe('in their two layouts', () => {
    // The fixture has two projects, too few to stand two to a side: the side quests' seven are laid
    // out as a fan for these.
    it('stand in a fan where there is room, two to each side in view', () => {
      siteActions.resizeTo(1280, 800);
      clockActions.takeClock();
      deckActions.visitWithTheSideQuestsAsAFan();
      deckPage.deck(SIDE).should('have.attr', 'data-deck-live');
      deckActions.scrollTo(SIDE);
      deckPage.standing(SIDE).should((cards) => {
        expect(cards.map(({ pos }) => pos)).to.deep.equal(['1', '2', '-2', '-1']);
        for (const { pos, showing } of cards) expect(showing, pos).to.be.greaterThan(0);
        for (const { pos, overFront } of cards) {
          if (pos === '1' || pos === '-1') expect(overFront, pos).to.equal(true);
        }
      });
      deckPage.tilts(SIDE).should('deep.equal', [0, 0, 0, 0, 0, 0, 0]);
      deckPage.veils(SIDE).should('deep.equal', ['0', '0.16', '0.3', '0', '0', '0.3', '0.16']);
    });

    it('stand as they did where the fan has no room', () => {
      siteActions.resizeTo(390, 844);
      clockActions.takeClock();
      deckActions.visitWithTheSideQuestsAsAFan();
      deckPage.deck(SIDE).should('have.attr', 'data-deck-live');
      deckPage.veils(SIDE).should('deep.equal', ['0', '0.16', '0.42', '0', '0', '0.42', '0.16']);
    });

    for (const width of [1280, 390]) {
      it(`lie in a pile, the side quests, each askew, higher or lower, and the front one straight, at ${width} wide`, () => {
        siteActions.resizeTo(width, 800);
        open();
        deckPage.tilts(SIDE).should('deep.equal', [0, 6, -5, 0, 0, 9, -7.5]);
        deckPage.drops(SIDE).should('deep.equal', [0, 16, -20, 0, 0, 22, -12]);
        deckPage.veils(SIDE).should('deep.equal', ['0', '0.1', '0.28', '0', '0', '0.28', '0.1']);
        deckPage.tilts(PROJECTS).should('deep.equal', [0, 0]);
        deckActions.swipeOn(SIDE);
        deckPage.tilts(SIDE).should('deep.equal', [-7.5, 0, 6, -5, 0, 0, 9]);
      });
    }

    for (const width of [320, 390, 768, 1280]) {
      it(`let nothing of the home page stick out sideways at ${width} wide`, () => {
        siteActions.resizeTo(width, 800);
        open();
        sitePage.layoutWidth().should('eq', width);
        sitePage.scrollWidth().should('be.at.most', width);
        deckActions.swipeOn(SIDE);
        deckPage.frontName(SIDE).should('eq', SECOND);
        sitePage.scrollWidth().should('be.at.most', width);
      });
    }
  });

  it('wear the emblem of their kind, a window for a project and the code mark for the rest', () => {
    open();
    deckPage.emblems(PROJECTS).should('deep.equal', ['window window', 'window window']);
    // Two faces for a card with a picture, one for a card without.
    deckPage
      .emblems(SIDE)
      .should('deep.equal', [
        'code code',
        'code',
        'code',
        'code code',
        'code',
        'code',
        'code code',
      ]);
  });

  // There are five colours, given by place.
  it('show each card’s backdrop in the colour of its cartridge', () => {
    open();
    for (const [deck, hues] of [
      [PROJECTS, ['1', '2']],
      [SIDE, ['1', '2', '3', '4', '5', '1', '2']],
    ] as const) {
      deckPage.cartridgeHues(deck).should('deep.equal', hues);
      deckPage.backdropHues(deck).should('deep.equal', hues);
    }
  });

  for (const [width, height] of [
    [1280, 720],
    [390, 844],
  ] as const) {
    it(`lay the B side out as the A side, with the description on a panel, at ${width} wide`, () => {
      siteActions.resizeTo(width, height);
      open();
      for (const deck of [PROJECTS, SIDE] as const) {
        deckPage.frontSides(deck).should((sides) => {
          const { emblem, title, facts, panel, words, pageWords, inset } = sides;
          expect(emblem[1], 'emblem from its edge').to.be.closeTo(emblem[0], 0.5);
          expect(title[1], 'title from the top').to.be.closeTo(title[0], 0.5);
          expect(facts[1], 'facts from the top').to.be.closeTo(facts[0], 0.5);
          // That it is not the label's own colour is for the accessibility gate to say.
          expect(panel).not.to.equal('rgba(0, 0, 0, 0)');
          expect(words).to.equal(pageWords);
          expect(inset).to.equal('10px 12px');
        });
      }
    });
  }

  it('show the front one from behind, with no pins and its emblem mirrored, and its words not', () => {
    open();
    for (const deck of [PROJECTS, SIDE] as const) {
      deckPage.frontSides(deck).should(({ pins, emblemWay, wordsMirrored }) => {
        expect(pins, 'strips of pins on the A side and the B side').to.deep.equal([1, 0]);
        expect(emblemWay, 'the emblem of each, -1 for mirrored').to.deep.equal([1, -1]);
        expect(wordsMirrored, 'the words are mirrored').to.equal(false);
      });
    }
  });

  // Only Chrome can be told that it is printing, which shows the plain grid as no scripting does.
  describe('on paper', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('draw each card once, as a cartridge lying flat with its description in sight', () => {
      // Tall enough for every card to be in the window, where a point of it can be asked about.
      siteActions.resizeTo(1280, 4000);
      open();
      chromeActions.showPrinted();
      deckPage.backdrops(SIDE).should('have.length', NAMES.length).and('not.be.visible');
      // One title, one facts line and one description, and of the cartridge one top band and pins.
      deckPage.partsDrawn(PROJECTS).should('deep.equal', Array(2).fill('1 1 1 2'));
      deckPage.partsDrawn(SIDE).should('deep.equal', Array(NAMES.length).fill('1 1 1 2'));
      // With a picture, the description is under the cartridge; without one, on it.
      const pictured = 'band wide picture under link';
      const bare = 'band wide - on link';
      deckPage.lyingFlat(PROJECTS).should('deep.equal', [pictured, pictured]);
      deckPage
        .lyingFlat(SIDE)
        .should('deep.equal', [pictured, bare, bare, pictured, bare, bare, pictured]);
    });
  });

  // Only Chrome can be asked for reduced motion.
  describe('with reduced motion wanted', { browser: { family: 'chromium' } }, () => {
    // The browser keeps what it was told from one test to the next.
    afterEach(() => chromeActions.showAsUsual());

    it('still end with the B side of the front one showing, and the A side of the others', () => {
      chromeActions.showIn('light');
      open();
      deckPage.faces(PROJECTS).should('deep.equal', ['B', 'A']);
      deckActions.swipeOn(PROJECTS);
      deckPage.faces(PROJECTS).should('deep.equal', ['A', 'B']);
    });

    it('make no turn by themselves', () => {
      chromeActions.showIn('light');
      open();
      bring(SIDE);
      clockActions.passTime(60_000);
      deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
    });
  });
});
