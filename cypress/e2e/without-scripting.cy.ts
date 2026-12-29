import * as withoutScriptingActions from '../actions/without-scripting';
import * as withoutScriptingPage from '../pages/without-scripting';

const LIGHT_ON = 'rgb(242, 194, 48)';
// Tall enough to have the whole of the longest page here in view, so that every link can be tried.
const TALL = 6000;

type Placed = withoutScriptingPage.Placed;

// Each two of them of which one lies over the other.
function overlapping(placed: readonly Placed[]): string[] {
  return placed.flatMap((one, at) =>
    placed.slice(at + 1).flatMap((other) => {
      const [a, b] = [one.box, other.box];
      const across = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const down = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      return across > 0.5 && down > 0.5 ? [`${one.name} and ${other.name}`] : [];
    }),
  );
}

describe('Without scripting', () => {
  // What every test here rests on: a frame that did run scripts would show the page with them.
  afterEach(() => {
    withoutScriptingPage.scripting().should('deep.equal', { outside: true, inside: false });
  });

  for (const [shelf, names] of [
    ['built-and-shipped', ['Fixture private product', 'Fixture app']],
    [
      'side-projects',
      [
        'Fixture public study',
        'Fixture sanitized study',
        'Fixture private study',
        'Fixture tool',
        'Fixture live study',
        'Fixture gadget',
        'Fixture script',
      ],
    ],
  ] as const) {
    it(`every card of ${shelf} stands in a plain grid, upright, clear of the others, its link in reach`, () => {
      for (const width of [1280, 390]) {
        withoutScriptingActions.open('/', { width, height: TALL });
        withoutScriptingPage.turned(shelf).should('eq', 0);
        withoutScriptingPage.cards(shelf).should((cards) => {
          expect(cards.map(({ name }) => name)).to.deep.equal(names);
          expect(overlapping(cards), `overlapping at ${width}`).to.deep.equal([]);
          const outOfReach = cards.filter(({ link }) => !link).map(({ name }) => name);
          expect(outOfReach, `links out of reach at ${width}`).to.deep.equal([]);
          expect(cards.map(({ opacity }) => opacity)).to.deep.equal(names.map(() => 1));
        });
      }
    });
  }

  // A polaroid lies askew with scripting and without, so its corners may cross another's.
  it('every polaroid of the home page is there, its link in reach and its camera data uncovered', () => {
    withoutScriptingActions.open('/', { height: TALL });
    withoutScriptingPage.cards('latest-photos').should((polaroids) => {
      expect(polaroids.map(({ link, opacity }) => ({ link, opacity }))).to.deep.equal([
        { link: true, opacity: 1 },
        { link: true, opacity: 1 },
        { link: true, opacity: 1 },
      ]);
    });
    withoutScriptingPage.coveredData().should('deep.equal', []);
  });

  it('the home page scrolls like any other, with no rail and no backdrop, and a card leads to its page', () => {
    withoutScriptingActions.open('/');
    withoutScriptingPage
      .movingParts()
      .should('deep.equal', { rail: false, backdrops: false, paged: false, snap: 'none' });
    // Between two places where a page of shelves would rest, and there it stays.
    withoutScriptingActions.scrollTo(313);
    withoutScriptingPage.scrolled().should('eq', 313);
    withoutScriptingActions.follow('Fixture app');
    withoutScriptingPage.address().should('eq', '/products/fixture-app');
  });

  for (const { width, text } of [
    { width: 1280, text: 'beside' },
    { width: 390, text: 'under' },
  ]) {
    it(`every product of the list has its text ${text} its cartridge at ${width} wide, and nothing is faint`, () => {
      withoutScriptingActions.open('/products', { width });
      withoutScriptingPage.rows().should('deep.equal', [
        { name: 'Fixture private product', text, faint: false },
        { name: 'Fixture app', text, faint: false },
      ]);
    });
  }

  it("on an entry's page the cartridge goes in, the light comes on and the content is there", () => {
    withoutScriptingActions.open('/products/fixture-app');
    withoutScriptingPage.arrival().should('deep.equal', {
      content: 1,
      cartridgeInSlot: true,
      light: LIGHT_ON,
      running: 0,
    });
  });

  // The browser scrolls to the link that takes the focus, which is the cartridge's title, and the
  // cartridge goes on below it. A link out of view Chrome puts in the middle of the window, and
  // Firefox just inside it.
  describe("a cartridge at the foot of an entry's page is clear of the bar once its link has the focus", () => {
    it('from the top of the page', () => {
      withoutScriptingActions.open('/products/fixture-app');
      withoutScriptingPage.underBar('Fixture private product').should(({ link }) => {
        expect(link, 'the link, out of view').to.be.greaterThan(0);
      });
      withoutScriptingActions.focus('Fixture private product');
      withoutScriptingPage.underBar('Fixture private product').should(({ cartridge }) => {
        expect(cartridge).to.be.at.most(0);
      });
    });

    // Firefox does not scroll to a link that is in view already.
    it('from where the link alone is in view', { browser: '!firefox' }, () => {
      withoutScriptingActions.open('/products/fixture-app');
      withoutScriptingActions.scrollUntilAboveBar('Fixture private product', 4);
      withoutScriptingPage.underBar('Fixture private product').should(({ link, cartridge }) => {
        expect(link, 'the link').to.be.closeTo(-4, 1);
        expect(cartridge, 'the cartridge, under the bar').to.be.greaterThan(20);
      });
      withoutScriptingActions.focus('Fixture private product');
      withoutScriptingPage.underBar('Fixture private product').should(({ cartridge }) => {
        expect(cartridge).to.be.at.most(0);
      });
    });
  });
});
