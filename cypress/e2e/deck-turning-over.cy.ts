// A deck's cartridges as they turn over: which do, and that no face is ever seen backwards. Where the
// cards sit and what turns the deck is in deck.cy.ts.
import * as clockActions from '../actions/clock';
import * as deckActions from '../actions/deck';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
import * as deckPage from '../pages/deck';

const PRODUCTS = 'Built and shipped';
const SIDE = 'Side projects';

const FIRST = 'Fixture public study';
const SECOND = 'Fixture sanitized study';
const THIRD = 'Fixture private study';
const GADGET = 'Fixture gadget';
const LAST = 'Fixture script';

// The home page, once the decks' script has run. Its timers are the test's, so that no deck makes its
// one turn by itself in the middle of a test that does not ask for it.
function open(): void {
  clockActions.takeClock();
  shelvesActions.visit('/');
  deckPage.deck(PRODUCTS).should('have.attr', 'data-deck-live');
  deckPage.deck(SIDE).should('have.attr', 'data-deck-live');
}

describe('The cartridges of a deck, turning over', () => {
  // With the sixth card in front, a click on the first, two places on, takes the seventh from the
  // right of the deck to its left. On a phone the first is out of sight behind the one before it.
  it('do not turn over a card that crosses the deck, as they do the one that comes to the front', () => {
    siteActions.resizeTo(1280, 800);
    open();
    deckActions.focusCard(SIDE, GADGET);
    deckPage.frontName(SIDE).should('eq', GADGET);
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.clickCardBehind(SIDE, FIRST);
    deckPage.frontName(SIDE).should('eq', FIRST);
    deckPage.turnOvers(SIDE).should((cards) => {
      expect(cards[6], 'the card that crosses').to.equal('jump, not turning');
      expect(cards[0], 'the card that comes to the front').to.equal('turning');
    });
    // The next turn takes it nowhere across, and it turns over as ever.
    deckActions.swipeBack(SIDE);
    deckPage.turnOvers(SIDE).should((cards) => {
      expect(cards[6]).not.to.match(/^jump/);
    });
  });

  // A turn takes 700ms, and its faces change half way through.
  const MOMENTS = [0, 100, 200, 300, 400, 500, 600, 690];

  // Each click is sent to the card itself: these are about the turn, not about where a pointer lands,
  // and a card need not be in the window for them.
  function openAtRest(): void {
    open();
    deckActions.endTheTurn(SIDE);
  }

  it('show no face backwards at any moment of a turn by two places', () => {
    siteActions.resizeTo(1280, 800);
    openAtRest();
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, THIRD);
    deckPage.frontName(SIDE).should('eq', THIRD);
    for (const moment of MOMENTS) {
      deckActions.showTheTurnAt(SIDE, moment);
      deckPage.readingBackwards(SIDE).should('deep.equal', []);
    }
    deckPage.turnOvers(SIDE).should((cards) => {
      expect(cards[0], 'the card that left the front').to.equal('turning');
    });
  });

  // The first click sends the first card from the front to the left, and the second, before its
  // turn is half done, takes it across to the right.
  it('show no face backwards when a second turn takes a card across in the middle of its turn', () => {
    siteActions.resizeTo(1280, 800);
    openAtRest();
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, SECOND);
    deckPage.frontName(SIDE).should('eq', SECOND);
    deckActions.showTheTurnAt(SIDE, 100);
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, LAST);
    deckPage.frontName(SIDE).should('eq', LAST);
    for (const moment of MOMENTS) {
      deckActions.showTheTurnAt(SIDE, moment);
      deckPage.readingBackwards(SIDE).should((cards) => {
        expect(cards, 'the card that crosses').not.to.include(FIRST);
        expect(cards).to.deep.equal([]);
      });
    }
  });

  // A cartridge that is still turning over when its card is given another side. The fixture's cards
  // with two faces are the first, the fourth and the last.
  function expectNoFaceBackwards(): void {
    for (const moment of MOMENTS) {
      deckActions.showTheTurnAt(SIDE, moment);
      deckPage.readingBackwards(SIDE).should('deep.equal', []);
    }
  }

  function expectAtRest(faces: string[]): void {
    deckActions.endTheTurn(SIDE);
    deckPage.faces(SIDE).should('deep.equal', faces);
  }

  const ALL_ON_A = ['A', 'A', 'A', 'A', 'A', 'A', 'A'];

  // The fourth card comes to the front, and before it is half over the sixth is clicked, which takes
  // it to the left: turned on from where it is, it would go nearly the whole way round.
  it('show no face backwards when a card on its way to the front is sent to the left', () => {
    siteActions.resizeTo(1280, 800);
    openAtRest();
    deckActions.tapCard(SIDE, THIRD);
    deckPage.frontName(SIDE).should('eq', THIRD);
    deckActions.endTheTurn(SIDE);
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, 'Fixture tool');
    deckPage.frontName(SIDE).should('eq', 'Fixture tool');
    deckActions.showTheTurnAt(SIDE, 100);
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, GADGET);
    deckPage.frontName(SIDE).should('eq', GADGET);
    expectNoFaceBackwards();
    expectAtRest(ALL_ON_A);
  });

  // The first card's faces have changed when it is sent back, and the way back is shorter than a
  // whole turn-over: the faces would change after it is past the quarter.
  it('show no face backwards when a turn is taken back after its faces have changed', () => {
    siteActions.resizeTo(1280, 800);
    openAtRest();
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, SECOND);
    deckPage.frontName(SIDE).should('eq', SECOND);
    deckActions.showTheTurnAt(SIDE, 500);
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, FIRST);
    deckPage.frontName(SIDE).should('eq', FIRST);
    expectNoFaceBackwards();
    expectAtRest(['B', 'A', 'A', 'A', 'A', 'A', 'A']);
  });

  it('show no face backwards for a click while the deck makes its first turn by itself', () => {
    siteActions.resizeTo(1280, 800);
    clockActions.takeClock();
    deckActions.visitHoldingTheFirstTurn();
    deckPage.deck(SIDE).should('have.attr', 'data-deck-live');
    deckPage.turnOvers(SIDE).should((cards) => {
      expect(cards[0], 'the card in front').to.equal('turning');
    });
    // As the page loads nothing but the front card turns over, and it as any turn does.
    expectNoFaceBackwards();
    // From the start again: faces that have changed do not change back with the turn's time.
    deckActions.visitHoldingTheFirstTurn();
    deckPage.deck(SIDE).should('have.attr', 'data-deck-live');
    deckActions.showTheTurnAt(SIDE, 100);
    deckPage.readingBackwards(SIDE).should('deep.equal', []);
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, SECOND);
    deckPage.frontName(SIDE).should('eq', SECOND);
    expectNoFaceBackwards();
    expectAtRest(ALL_ON_A);
  });

  // Left of the front by one place or by two is one side: the turn that runs ends where it should.
  it('let a card turn on whose side a second turn does not change', () => {
    siteActions.resizeTo(1280, 800);
    openAtRest();
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, SECOND);
    deckPage.frontName(SIDE).should('eq', SECOND);
    deckActions.showTheTurnAt(SIDE, 100);
    deckActions.holdTurnOversAtTheNextClick(SIDE);
    deckActions.tapCard(SIDE, THIRD);
    deckPage.frontName(SIDE).should('eq', THIRD);
    deckPage.turnOvers(SIDE).should((cards) => {
      expect(cards[0], 'the card that goes on to the left').to.equal('turning');
    });
    expectNoFaceBackwards();
    expectAtRest(ALL_ON_A);
  });
});
