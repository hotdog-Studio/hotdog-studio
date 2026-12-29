// Visual regression (spec §8.4): each kind of page of the fixture build, at two sizes, in both schemes.
import * as albumActions from '../actions/album';
import * as chromeActions from '../actions/chrome';
import * as notFoundActions from '../actions/not-found';
import * as qualityActions from '../actions/quality';
import * as siteActions from '../actions/site';
import * as slotBarActions from '../actions/slot-bar';
import * as visualActions from '../actions/visual';
import * as deckPage from '../pages/deck';
import * as shelvesPage from '../pages/shelves';
import * as lightboxPage from '../pages/lightbox';
import * as listPage from '../pages/list-shelves';
import * as qualityPage from '../pages/quality';
import * as sitePage from '../pages/site';
import * as visualPage from '../pages/visual';
import { PAGES, pictureName, SCHEMES, SIZES, type PageName } from '../../scripts/visual/pictures';

// The home page at one of its stops: the top, or the shelf that the address names. A deck says when
// its script has run, and the card in front has turned over by then: with reduced motion, which the
// pictures ask for, that takes no time, nothing is faint or small, and no deck turns by itself.
function homeAt(shelf?: string): void {
  siteActions.visit(shelf === undefined ? '/' : `/#${shelf}`);
  deckPage.deck('Built and shipped').should('have.attr', 'data-deck-live');
  deckPage.deck('Side projects').should('have.attr', 'data-deck-live');
  shelvesPage.currentShelves().should('deep.equal', [shelf ?? 'built-and-shipped']);
  if (shelf !== undefined) shelvesPage.offStop(shelf).should('be.closeTo', 0, 1);
}

// A list's script says which shelf the page is at by lighting one of the rail's lights, also where
// the window is too small to show the rail.
function openList(path: string): void {
  siteActions.visit(path);
  listPage.litNames().should('have.length', 1);
}

// Each opens its page, and waits for the last thing that the page draws by script.
const OPEN: Record<PageName, () => void> = {
  home: () => homeAt(),
  'home-built-and-shipped': () => homeAt('built-and-shipped'),
  'home-side-projects': () => homeAt('side-projects'),
  'home-latest-photos': () => homeAt('latest-photos'),
  products: () => openList('/products'),
  product: () => siteActions.visit('/products/fixture-app'),
  'side-projects': () => openList('/side-projects'),
  'side-project': () => siteActions.visit('/side-projects/fixture-script'),
  // Its foot, where the other side projects are cartridges.
  'side-project-foot': () => {
    siteActions.visit('/side-projects/fixture-script');
    slotBarActions.scrollToEnd();
  },
  'case-study': () => siteActions.visit('/side-projects/fixture-public'),
  photos: () => openList('/photos'),
  album: () => albumActions.visit('album-newer'),
  lightbox: () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage.counter().should('have.text', '1 / 3');
  },
  about: () => siteActions.visit('/about'),
  'not-found': () => notFoundActions.visitMissing('/no-such-page'),
  quality: () => {
    qualityActions.visit();
    qualityPage.statusText().should('not.equal', '');
  },
};

for (const size of SIZES) {
  const { width, height } = size;
  describe(`at ${width} by ${height}`, () => {
    for (const page of PAGES) {
      for (const scheme of SCHEMES) {
        it(`the ${page} page looks as it did, ${scheme}`, () => {
          siteActions.resizeTo(width, height);
          chromeActions.showIn(scheme);
          chromeActions.forgetFiles();
          OPEN[page]();
          sitePage.h1Texts().should('have.length', 1);
          visualActions.settle();
          visualPage.picture(pictureName(page, size, scheme)).should((comparison) => {
            expect(comparison.problem, comparison.name).to.equal(undefined);
          });
        });
      }
    }
  });
}
