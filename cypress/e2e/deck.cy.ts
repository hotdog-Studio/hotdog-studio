import * as chromeActions from '../actions/chrome';
import * as deckActions from '../actions/deck';
import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as deckPage from '../pages/deck';
import type { DeckName } from '../pages/deck';
import * as sitePage from '../pages/site';

const PRODUCTS = 'Built and shipped';
const SIDE = 'Side projects';

const FIRST = 'Fixture public study';
const SECOND = 'Fixture sanitized study';
const THIRD = 'Fixture private study';
const LAST = 'Fixture script';
const NAMES = [FIRST, SECOND, THIRD, 'Fixture tool', 'Fixture live study', 'Fixture gadget', LAST];
const AT_THE_START = ['0', '1', '2', 'out', 'out', '-2', '-1'];

// The home page with the clock in the test's hands and the deck in view, once it turns by itself.
function watch(deck: DeckName): void {
  deckActions.takeClock();
  homeActions.visit();
  deckActions.scrollTo(deck);
  deckPage.deck(deck).should('have.attr', 'data-deck-turning');
}

describe('Card decks', () => {
  it('start with the first card in front, with their controls showing and nothing said', () => {
    homeActions.visit();
    deckPage.controls(PRODUCTS).should('be.visible');
    deckPage.controls(SIDE).should('be.visible');
    deckPage.positions(PRODUCTS).should('deep.equal', ['0', '1']);
    deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
    deckPage.toggleText(SIDE).should('eq', 'Pause');
    deckPage.toggleIcons(SIDE).should('deep.equal', ['when-playing']);
    deckPage.status(PRODUCTS).should('eq', '');
    deckPage.status(SIDE).should('eq', '');
  });

  it('turn with Next and Previous, wrapping round at both ends, and say which card is in front', () => {
    homeActions.visit();
    deckActions.previous(SIDE);
    deckPage.positions(SIDE).should('deep.equal', ['1', '2', 'out', 'out', '-2', '-1', '0']);
    deckPage.status(SIDE).should('eq', 'Card 7 of 7: Fixture script');
    deckActions.next(SIDE);
    deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
    deckPage.status(SIDE).should('eq', 'Card 1 of 7: Fixture public study');
    deckActions.next(PRODUCTS);
    deckPage.frontName(PRODUCTS).should('eq', 'Fixture app');
    deckPage.status(PRODUCTS).should('eq', 'Card 2 of 2: Fixture app');
    deckActions.next(PRODUCTS);
    deckPage.frontName(PRODUCTS).should('eq', 'Fixture private product');
    // Each deck turns by itself alone, and a turn moves no card in the page.
    deckPage.status(SIDE).should('eq', 'Card 1 of 7: Fixture public study');
    deckPage.cardNames(SIDE).should('deep.equal', NAMES);
  });

  it('bring a card behind to the front for a click on it, staying on the page, and open the front one', () => {
    homeActions.visit();
    deckActions.clickCardBehind(PRODUCTS, 'Fixture app');
    deckPage.frontName(PRODUCTS).should('eq', 'Fixture app');
    deckPage.status(PRODUCTS).should('eq', 'Card 2 of 2: Fixture app');
    deckActions.clickCardBehind(SIDE, LAST);
    deckPage.frontName(SIDE).should('eq', LAST);
    deckPage.status(SIDE).should('eq', 'Card 7 of 7: Fixture script');
    sitePage.address().should('eq', '/');
    deckActions.clickCard(PRODUCTS, 'Fixture app');
    sitePage.address().should('eq', '/products/fixture-app');
  });

  it('leave a click that no pointer made to the link it is on, on a card behind too', () => {
    homeActions.visit();
    deckPage.controls(SIDE).should('be.visible');
    deckActions.activateLink(SIDE, LAST);
    sitePage.address().should('eq', '/side-projects/fixture-script');
  });

  it(
    'bring a card behind to the front when Tab reaches it, saying nothing',
    { browser: '!webkit' },
    () => {
      homeActions.visit();
      deckActions.focusCard(SIDE, FIRST);
      siteActions.pressTab();
      deckPage.link(SIDE, SECOND).should('have.focus');
      deckPage.positions(SIDE).should('deep.equal', ['-1', '0', '1', '2', 'out', 'out', '-2']);
      deckPage.status(SIDE).should('eq', '');
      // The ring is round the whole cartridge.
      deckPage.ringStyle(SIDE, SECOND).should('eq', 'solid');
      deckPage.ringStyle(SIDE, FIRST).should('eq', 'none');
    },
  );

  it('bring even a card that is out of sight to the front when it takes the focus, leaving the status as it was', () => {
    homeActions.visit();
    deckActions.next(SIDE);
    deckPage.status(SIDE).should('eq', 'Card 2 of 7: Fixture sanitized study');
    deckActions.focusCard(SIDE, 'Fixture live study');
    deckPage.frontName(SIDE).should('eq', 'Fixture live study');
    deckPage.status(SIDE).should('eq', 'Card 2 of 7: Fixture sanitized study');
  });

  it('turn for a touch drag across the cards: on for a drag to the left, back for one to the right', () => {
    homeActions.visit();
    deckPage.controls(SIDE).should('be.visible');
    deckActions.drag(SIDE, FIRST, { x: -120 });
    deckPage.frontName(SIDE).should('eq', SECOND);
    deckPage.status(SIDE).should('eq', 'Card 2 of 7: Fixture sanitized study');
    deckActions.drag(SIDE, SECOND, { x: 120 }, { pointerType: 'pen' });
    deckPage.frontName(SIDE).should('eq', FIRST);
    deckPage.status(SIDE).should('eq', 'Card 1 of 7: Fixture public study');
  });

  it('turn nothing for a short drag, one down the page, one with a mouse or one the browser takes over', () => {
    homeActions.visit();
    deckPage.controls(SIDE).should('be.visible');
    deckActions.drag(SIDE, FIRST, { x: -39 });
    deckActions.drag(SIDE, FIRST, { x: -80, y: 200 });
    deckActions.drag(SIDE, FIRST, { x: -120 }, { pointerType: 'mouse' });
    deckActions.drag(SIDE, FIRST, { x: -120 }, { takenOver: true });
    deckPage.positions(SIDE).should('deep.equal', AT_THE_START);
    deckPage.status(SIDE).should('eq', '');
  });

  it('cancel the click that may follow a drag, and no other', () => {
    homeActions.visit();
    deckPage.controls(SIDE).should('be.visible');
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

  describe('with cartridges of two faces', () => {
    it('show the B side of the front one and the A side of the others, and again after a turn', () => {
      homeActions.visit();
      deckPage.faces(PRODUCTS).should('deep.equal', ['B', 'A']);
      deckActions.next(PRODUCTS);
      deckPage.faces(PRODUCTS).should('deep.equal', ['A', 'B']);
      deckPage.faces(SIDE).should('deep.equal', ['B', 'A', 'A', 'A', 'A', 'A', 'A']);
      // The next one has no picture, so one face.
      deckActions.next(SIDE);
      deckPage.faces(SIDE).should('deep.equal', ['A', 'A', 'A', 'A', 'A', 'A', 'A']);
      deckActions.previous(SIDE);
      deckActions.previous(SIDE);
      deckPage.faces(SIDE).should('deep.equal', ['A', 'A', 'A', 'A', 'A', 'A', 'B']);
    });

    it('show a description on the front one alone, but for a cartridge with no picture', () => {
      homeActions.visit();
      deckPage.controls(SIDE).should('be.visible');
      deckPage.cardPictures(SIDE, SECOND).should('have.length', 0);
      deckPage.cardPictures(SIDE, LAST).should('have.length', 1);
      // At the side, the one with a picture shows its picture.
      deckPage.descriptionShows(SIDE, LAST).should('eq', false);
      deckPage.descriptionShows(SIDE, SECOND).should('eq', true);
      deckActions.next(SIDE);
      deckPage.frontName(SIDE).should('eq', SECOND);
      deckPage.descriptionShows(SIDE, SECOND).should('eq', true);
      deckActions.previous(SIDE);
      deckActions.previous(SIDE);
      deckPage.descriptionShows(SIDE, SECOND).should('eq', true);
      deckPage.descriptionShows(SIDE, LAST).should('eq', true);
    });

    it('bring the front picture up behind them, and draw none for a card without one', () => {
      homeActions.visit();
      deckPage.frontPicture(PRODUCTS).then((first) => {
        deckPage.pictureBehind(PRODUCTS).should('eq', first);
        deckActions.next(PRODUCTS);
        deckPage.frontName(PRODUCTS).should('eq', 'Fixture app');
        deckPage.pictureBehind(PRODUCTS).should('not.eq', first).and('not.eq', '');
      });
      deckPage.pictureBehind(SIDE).should('not.eq', '');
      deckActions.next(SIDE);
      deckPage.pictureBehind(SIDE).should('eq', '');
      deckActions.previous(SIDE);
      deckActions.previous(SIDE);
      deckPage.frontPicture(SIDE).then((cover) => {
        expect(cover).not.to.equal('');
        deckPage.pictureBehind(SIDE).should('eq', cover);
      });
    });

    it('keep each backdrop where its card is', () => {
      homeActions.visit();
      deckPage.backdropPositions(PRODUCTS).should('deep.equal', ['0', '1']);
      deckPage.backdropPositions(SIDE).should('deep.equal', AT_THE_START);
      deckActions.previous(SIDE);
      deckPage
        .backdropPositions(SIDE)
        .should('deep.equal', ['1', '2', 'out', 'out', '-2', '-1', '0']);
      deckActions.next(SIDE);
      deckActions.next(SIDE);
      deckPage
        .backdropPositions(SIDE)
        .should('deep.equal', ['-1', '0', '1', '2', 'out', 'out', '-2']);
      deckActions.next(PRODUCTS);
      deckPage.backdropPositions(PRODUCTS).should('deep.equal', ['1', '0']);
    });

    // The browser then draws the file it already has, larger: a backdrop costs no download.
    it('ask for the same files behind the cartridges as on them', () => {
      homeActions.visit();
      for (const name of [PRODUCTS, SIDE] as const) {
        deckPage.cardPictureRequests(name).then((requests) => {
          expect(requests.some((request) => request !== '')).to.equal(true);
          deckPage.backdropPictureRequests(name).should('deep.equal', requests);
        });
      }
    });

    // The link covers the whole cartridge, whichever face is showing.
    it('open the front one for a click anywhere on it', () => {
      homeActions.visit();
      for (const name of [PRODUCTS, SIDE] as const) {
        deckActions.scrollTo(name);
        deckPage.frontShareOnItsLink(name).should('eq', 1);
        deckActions.next(name);
        deckActions.scrollTo(name);
        deckPage.frontShareOnItsLink(name).should('eq', 1);
      }
    });

    it('turn over the card of a deck of one too', () => {
      deckActions.visitWithOneProduct();
      deckPage.positions(PRODUCTS).should('deep.equal', ['0']);
      deckPage.faces(PRODUCTS).should('deep.equal', ['B']);
    });
  });

  describe('turning by themselves', () => {
    it('turn every seven seconds, saying nothing', () => {
      watch(SIDE);
      deckActions.passTime(6999);
      deckPage.frontName(SIDE).should('eq', FIRST);
      deckActions.passTime(1);
      deckPage.frontName(SIDE).should('eq', SECOND);
      deckActions.passTime(7000);
      deckPage.frontName(SIDE).should('eq', THIRD);
      deckPage.status(SIDE).should('eq', '');
    });

    it('start the wait afresh after a turn the visitor makes', () => {
      watch(SIDE);
      deckActions.passTime(4000);
      deckActions.drag(SIDE, FIRST, { x: -120 });
      deckActions.passTime(6999);
      deckPage.frontName(SIDE).should('eq', SECOND);
      deckActions.passTime(1);
      deckPage.frontName(SIDE).should('eq', THIRD);
    });

    it('do not turn while a pointer is over the deck', () => {
      watch(SIDE);
      deckActions.passTime(4000);
      deckActions.pointerOnto(SIDE);
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', FIRST);
      deckActions.pointerAway(SIDE);
      deckPage.deck(SIDE).should('have.attr', 'data-deck-turning');
      deckActions.passTime(6999);
      deckPage.frontName(SIDE).should('eq', FIRST);
      deckActions.passTime(1);
      deckPage.frontName(SIDE).should('eq', SECOND);
    });

    it('do not turn while the focus is inside the deck', () => {
      watch(SIDE);
      deckActions.focusCard(SIDE, FIRST);
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', FIRST);
      deckActions.takeFocusAway(SIDE);
      deckPage.deck(SIDE).should('have.attr', 'data-deck-turning');
      deckActions.passTime(7000);
      deckPage.frontName(SIDE).should('eq', SECOND);
    });

    // The pointer goes back to the deck to press Play, and the click leaves the focus on the button:
    // either would hold the deck still.
    function pauseThenPlay(): void {
      watch(SIDE);
      deckActions.pauseOrPlay(SIDE);
      deckPage.toggleText(SIDE).should('eq', 'Play');
      deckPage.toggleIcons(SIDE).should('deep.equal', ['when-paused']);
      deckPage.deck(SIDE).should('have.attr', 'data-deck-paused');
      deckActions.letGo(SIDE);
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', FIRST);
      deckActions.pointerOnto(SIDE);
      deckActions.pauseOrPlay(SIDE);
      deckPage.toggleText(SIDE).should('eq', 'Pause');
      deckPage.toggleButton(SIDE).should('have.focus');
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-paused');
    }

    it('turn again after Play, with the pointer and the focus still where they pressed it', () => {
      pauseThenPlay();
      deckPage.deck(SIDE).should('have.attr', 'data-deck-turning');
      deckActions.passTime(6999);
      deckPage.frontName(SIDE).should('eq', FIRST);
      deckActions.passTime(1);
      deckPage.frontName(SIDE).should('eq', SECOND);
    });

    it('stop again for a pointer that comes back after Play', () => {
      pauseThenPlay();
      deckActions.pointerAway(SIDE);
      deckActions.pointerOnto(SIDE);
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', FIRST);
    });

    it('stop again for a focus that moves in the deck after Play', () => {
      pauseThenPlay();
      deckActions.focusCard(SIDE, FIRST);
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', FIRST);
    });

    // Such a browser says nothing of a pointer that has not moved, so the press is what says it is there.
    it('stop again for a press after Play in a browser that gives a button no focus', () => {
      pauseThenPlay();
      deckActions.pressNextWithoutFocus(SIDE);
      deckPage.frontName(SIDE).should('eq', SECOND);
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', SECOND);
    });

    it('do not turn a deck that is out of view', () => {
      deckActions.takeClock();
      homeActions.visit();
      deckPage.controls(SIDE).should('be.visible');
      deckPage.shareInView(SIDE).should('be.lessThan', 0.5);
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', FIRST);
      deckActions.scrollTo(SIDE);
      deckPage.deck(SIDE).should('have.attr', 'data-deck-turning');
    });

    it('do not turn while the page is hidden', () => {
      watch(SIDE);
      deckActions.hidePage();
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', FIRST);
      deckActions.showPage();
      deckPage.deck(SIDE).should('have.attr', 'data-deck-turning');
      deckActions.passTime(7000);
      deckPage.frontName(SIDE).should('eq', SECOND);
    });
  });

  // Only Chrome can be told that it is printing, which shows the plain grid as no scripting does.
  it('wear the emblem of their kind, a window for a product and the code mark for the rest', () => {
    homeActions.visit();
    deckPage.emblems(PRODUCTS).should('deep.equal', ['window window', 'window window']);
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

  it('show each card’s backdrop in the colour of its cartridge', () => {
    homeActions.visit();
    for (const deck of [PRODUCTS, SIDE] as const) {
      deckPage.cartridgeHues(deck).then((hues) => {
        deckPage.backdropHues(deck).should('deep.equal', hues);
      });
    }
  });

  for (const [width, height] of [
    [1280, 720],
    [390, 844],
  ] as const) {
    it(`lay the B side out as the A side, with the description on a panel, at ${width} wide`, () => {
      siteActions.resizeTo(width, height);
      homeActions.visit();
      for (const deck of [PRODUCTS, SIDE] as const) {
        deckPage.controls(deck).should('be.visible');
        deckPage.frontSides(deck).should((sides) => {
          const { emblem, title, facts, panel, label, words, pageWords, inset } = sides;
          expect(emblem[1], 'emblem from its edge').to.be.closeTo(emblem[0], 0.5);
          expect(title[1], 'title from the top').to.be.closeTo(title[0], 0.5);
          expect(facts[1], 'facts from the top').to.be.closeTo(facts[0], 0.5);
          expect(panel).not.to.equal(label);
          expect(panel).not.to.equal('rgba(0, 0, 0, 0)');
          expect(words).to.equal(pageWords);
          expect(inset).to.equal('10px 12px');
        });
      }
    });
  }

  describe('on paper', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('draw each card once, as a cartridge lying flat with its description in sight', () => {
      // Tall enough for every card to be in the window, where a point of it can be asked about.
      siteActions.resizeTo(1280, 4000);
      homeActions.visit();
      deckPage.controls(SIDE).should('be.visible');
      chromeActions.showPrinted();
      deckPage.controls(PRODUCTS).should('not.be.visible');
      deckPage.controls(SIDE).should('not.be.visible');
      deckPage.backdrops(SIDE).should('have.length', NAMES.length).and('not.be.visible');
      // One title, one facts line and one description, and of the cartridge one top band and pins.
      deckPage.partsDrawn(PRODUCTS).should('deep.equal', Array(2).fill('1 1 1 2'));
      deckPage.partsDrawn(SIDE).should('deep.equal', Array(NAMES.length).fill('1 1 1 2'));
      // With a picture, the description is under the cartridge; without one, on it.
      const pictured = 'band wide picture under link';
      const bare = 'band wide - on link';
      deckPage.lyingFlat(PRODUCTS).should('deep.equal', [pictured, pictured]);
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
      homeActions.visit();
      deckPage.faces(PRODUCTS).should('deep.equal', ['B', 'A']);
      deckActions.next(PRODUCTS);
      deckPage.faces(PRODUCTS).should('deep.equal', ['A', 'B']);
    });

    it('never turn by themselves, and have no Pause button', () => {
      chromeActions.showIn('light');
      deckActions.takeClock();
      homeActions.visit();
      deckPage.controls(SIDE).should('be.visible');
      deckPage.toggleButton(SIDE).should('not.be.visible');
      deckActions.scrollTo(SIDE);
      deckPage.shareInView(SIDE).should('be.at.least', 0.5);
      deckPage.deck(SIDE).should('not.have.attr', 'data-deck-turning');
      deckActions.passTime(60_000);
      deckPage.frontName(SIDE).should('eq', FIRST);
      // They still turn when asked.
      deckActions.next(SIDE);
      deckPage.frontName(SIDE).should('eq', SECOND);
    });
  });
});
