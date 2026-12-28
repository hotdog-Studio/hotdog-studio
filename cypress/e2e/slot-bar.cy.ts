import * as albumActions from '../actions/album';
import * as chromeActions from '../actions/chrome';
import * as homeActions from '../actions/home';
import * as notFoundActions from '../actions/not-found';
import * as siteActions from '../actions/site';
import * as slotBarActions from '../actions/slot-bar';
import * as deckPage from '../pages/deck';
import * as lightboxPage from '../pages/lightbox';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';
import * as slotBarPage from '../pages/slot-bar';

const OFF = 'rgb(92, 92, 92)';
const ON = 'rgb(242, 194, 48)';
const MISSING = '/no-such-page';

// The pages with no cartridge of their own.
const EMPTY = ['/', '/products', '/side-projects', '/photos', '/about', '/quality', MISSING];

// One item of each kind, none of them the first of its list, and a side project with no picture.
const ITEMS = [
  {
    path: '/products/fixture-app',
    title: 'Fixture app',
    kind: 'Fixture desktop app',
    badge: 'Open source',
    emblem: 'chip',
    hue: '2',
    pictured: true,
  },
  {
    path: '/side-projects/fixture-script',
    title: 'Fixture script',
    kind: 'Fixture script',
    badge: 'Public source',
    emblem: 'chip',
    hue: '2',
    pictured: true,
  },
  {
    path: '/side-projects/fixture-private',
    title: 'Fixture private study',
    kind: '',
    badge: 'Private',
    emblem: 'chip',
    hue: '3',
    pictured: false,
  },
  {
    path: '/side-projects/fixture-gadget',
    title: 'Fixture gadget',
    kind: 'Fixture hardware project',
    badge: 'Private source',
    emblem: 'chip',
    hue: '1',
    pictured: false,
  },
  {
    path: '/photos/album-older',
    title: 'Fixture older album',
    kind: 'September 2024',
    badge: '2 photos',
    emblem: 'camera',
    hue: '2',
    pictured: true,
  },
] as const;

function open(path: string): void {
  if (path === MISSING) notFoundActions.visitMissing(path);
  else siteActions.visit(path);
}

describe('The bar at the bottom of the page', () => {
  it('is on every page of the site, with nothing in it that takes the focus', () => {
    servedPage.sitemapAddresses('/sitemap-0.xml').then((addresses) => {
      expect(addresses.length).to.be.greaterThan(10);
      for (const path of [...addresses.map((address) => new URL(address).pathname), MISSING]) {
        open(path);
        slotBarPage.bar().should('be.visible').and('have.attr', 'aria-hidden', 'true');
        slotBarPage.barFocusables().should('have.length', 0);
      }
    });
  });

  for (const path of EMPTY) {
    it(`has an empty slot, with its light off, on ${path}`, () => {
      open(path);
      slotBarPage.slotCarts().should('have.length', 0);
      slotBarPage.plugged().should('eq', false);
      slotBarPage.lightColour().should('eq', OFF);
    });
  }

  for (const { path, pictured, ...facts } of ITEMS) {
    it(`has the cartridge of ${facts.title} in the slot on its page`, () => {
      siteActions.visit(path);
      slotBarPage.plugged().should('eq', true);
      slotBarPage.inTheSlot().should((shown) => {
        const { picture, ...rest } = shown;
        expect(rest).to.deep.equal(facts);
        expect(picture !== '', 'has a picture').to.equal(pictured);
      });
      slotBarPage.slotFaces().should('have.length', 1);
    });
  }

  it('draws a product and a side project as their cards on the home page do', () => {
    for (const [deck, name, path] of [
      ['Built and shipped', 'Fixture app', '/products/fixture-app'],
      ['Side projects', 'Fixture script', '/side-projects/fixture-script'],
    ] as const) {
      homeActions.visit();
      deckPage.controls(deck).should('be.visible');
      slotBarPage.onTheHomePage(deck, name).then((card) => {
        expect(card.picture).not.to.equal('');
        siteActions.visit(path);
        slotBarPage.inTheSlot().should('deep.equal', card);
      });
    }
  });

  it('cuts an album’s cover to the cartridge’s shape, from its middle', () => {
    siteActions.visit('/photos/album-older');
    slotBarPage.slotPicture().should('have.css', 'object-position', '50% 50%');
    slotBarPage
      .slotPicture()
      .should('have.attr', 'alt', 'Fixture: older photo two')
      .and('have.css', 'aspect-ratio', '16 / 10');
  });

  // The stylesheet's own animations, held at each end in turn: nothing here waits for them.
  it('lets the cartridge into the slot as the page loads, and lights the light as it arrives', () => {
    siteActions.visit('/products/fixture-app');
    slotBarPage.animationNames().should('deep.equal', ['slot-bar-light', 'slot-bar-seat']);
    slotBarActions.holdWayInAtItsStart();
    slotBarPage.wayIn().should(({ barTop, cartFoot, light }) => {
      expect(barTop - cartFoot, 'from the foot of the cartridge to the bar').to.be.closeTo(10, 0.5);
      expect(light).to.equal(OFF);
    });
    slotBarActions.finishWayIn();
    sitePage.viewportSize().then(({ width }) => {
      // The top band of the cartridge as it is drawn: smaller by less where the window is narrow.
      const band = 46 * (width < 704 ? 0.6 : 0.4565);
      slotBarPage.wayIn().should(({ barTop, cartTop, cartFoot, light }) => {
        expect(barTop - cartTop, 'of the cartridge above the bar').to.be.closeTo(band, 0.5);
        expect(cartFoot).to.be.greaterThan(barTop);
        expect(light).to.equal(ON);
      });
    });
  });

  // Only Chrome can be asked for reduced motion.
  describe('with reduced motion wanted', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('has the cartridge in and the light on from the start, with no animation', () => {
      chromeActions.showIn('light');
      siteActions.visit('/products/fixture-app');
      slotBarPage.animationNames().should('deep.equal', []);
      slotBarPage.wayIn().should(({ barTop, cartTop, cartFoot, light }) => {
        expect(barTop - cartTop)
          .to.be.greaterThan(0)
          .and.lessThan(30);
        expect(cartFoot).to.be.greaterThan(barTop);
        expect(light).to.equal(ON);
      });
    });
  });

  for (const path of ['/', '/products/fixture-app']) {
    it(`leaves nothing on ${path} under itself once it has the focus, on a phone`, () => {
      siteActions.resizeTo(390, 844);
      siteActions.visit(path);
      if (path === '/') deckPage.controls('Side projects').should('be.visible');
      slotBarPage.focusableCount().then((count) => {
        expect(count).to.be.greaterThan(10);
        for (let index = 0; index < count; index += 1) {
          slotBarActions.focusFromBehindTheBar(index);
          slotBarPage.focusedUnderBar().should(({ name, below }) => {
            expect(below, name).to.be.at.most(0.5);
          });
        }
      });
    });
  }

  it('leaves the whole footer above itself on a page scrolled to its end', () => {
    for (const path of ['/', '/products/fixture-app', '/about', MISSING]) {
      open(path);
      slotBarActions.scrollToEnd();
      slotBarPage.footerUnderBar().should('be.at.most', 0.5);
    }
  });

  it('is covered by the photo viewer of an album, once that is open', () => {
    albumActions.visit('album-newer');
    slotBarPage.onTopOfTheBar().should('eq', 'bar');
    albumActions.openPhoto(1);
    lightboxPage.counter().should('have.text', '1 / 3');
    slotBarPage.onTopOfTheBar().should('eq', 'dialog');
  });

  // Only Chrome can be told that it is printing.
  describe('on paper', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('is not drawn, and no room is kept for it', () => {
      siteActions.visit('/products/fixture-app');
      slotBarPage.roomAtFoot().should('eq', '48px');
      chromeActions.showPrinted();
      slotBarPage.bar().should('not.be.visible');
      slotBarPage.roomAtFoot().should('eq', '0px');
    });
  });
});
