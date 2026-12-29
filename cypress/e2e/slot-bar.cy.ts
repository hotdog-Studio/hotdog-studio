import * as albumActions from '../actions/album';
import * as chromeActions from '../actions/chrome';
import * as homeActions from '../actions/home';
import * as notFoundActions from '../actions/not-found';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
import * as slotBarActions from '../actions/slot-bar';
import * as albumPage from '../pages/album';
import * as deckPage from '../pages/deck';
import * as lightboxPage from '../pages/lightbox';
import * as servedPage from '../pages/served';
import * as shelvesPage from '../pages/shelves';
import * as sitePage from '../pages/site';
import * as slotBarPage from '../pages/slot-bar';

const OFF = 'rgb(92, 92, 92)';
const ON = 'rgb(242, 194, 48)';
const MISSING = '/no-such-page';

// How wide a picture says it is drawn: on a card of the home page, in the slot, and, a photo of 3 by
// 2 being the cover, on an album's page.
const ON_A_CARD = '(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 100vw';
const IN_THE_SLOT = '10.5rem';
const ON_AN_ALBUM = '(max-width: 487px) 69vw, 21rem';

// The stylesheet's numbers: how much of the cartridge stands above the bar, its top band of 46px made
// smaller, by less where the window is narrow.
const bandAt = (width: number): number => 46 * (width < 704 ? 0.6 : 0.4565);

// The pages with no cartridge of their own.
const EMPTY = ['/', '/products', '/side-projects', '/photos', '/about', '/quality', MISSING];

// One item of each kind, none of them the first of its list, and a side project with no picture.
const ITEMS = [
  {
    path: '/products/fixture-app',
    title: 'Fixture app',
    kind: 'Fixture desktop app',
    badge: 'Open source',
    emblem: 'window',
    hue: '2',
    sizes: [IN_THE_SLOT],
  },
  {
    path: '/side-projects/fixture-script',
    title: 'Fixture script',
    kind: 'Fixture script',
    badge: 'Public source',
    emblem: 'code',
    hue: '2',
    sizes: [IN_THE_SLOT],
  },
  {
    path: '/side-projects/fixture-private',
    title: 'Fixture private study',
    kind: '',
    badge: 'Private source',
    emblem: 'code',
    hue: '3',
    sizes: [],
  },
  {
    path: '/side-projects/fixture-gadget',
    title: 'Fixture gadget',
    kind: 'Fixture hardware project',
    badge: 'Private source',
    emblem: 'code',
    hue: '1',
    sizes: [],
  },
  {
    path: '/photos/album-older',
    title: 'Fixture older album',
    kind: 'September 2024',
    badge: '2 photos',
    emblem: 'camera',
    hue: '2',
    sizes: [ON_AN_ALBUM],
  },
];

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

  for (const { path, sizes, ...facts } of ITEMS) {
    it(`has the cartridge of ${facts.title} in the slot on its page`, () => {
      siteActions.visit(path);
      slotBarPage.plugged().should('eq', true);
      slotBarPage.inTheSlot().should((shown) => {
        const { picture, sizes: said, ...rest } = shown;
        expect(rest).to.deep.equal(facts);
        expect(said).to.deep.equal(sizes);
        expect(picture !== '', 'has a picture').to.equal(sizes.length > 0);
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
      deckPage.deck(deck).should('have.attr', 'data-deck-live');
      slotBarPage.onTheHomePage(deck, name).then(({ sizes: onACard, ...card }) => {
        expect(card.picture).not.to.equal('');
        expect(onACard).to.deep.equal([ON_A_CARD]);
        siteActions.visit(path);
        // The same cartridge and the same files, said to be drawn at the slot's width.
        slotBarPage.inTheSlot().should('deep.equal', { ...card, sizes: [IN_THE_SLOT] });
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

  it('asks for an album’s cover as the album’s own polaroid does, so it costs no file of its own', () => {
    siteActions.visit('/photos/album-older');
    albumPage.photoRequest('Fixture: older photo two').then((onThePage) => {
      slotBarPage.slotPictureRequest().should('eq', onThePage);
    });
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
      const band = bandAt(width);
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
      sitePage.viewportSize().then(({ width }) => {
        slotBarPage.wayIn().should(({ barTop, cartTop, cartFoot, light }) => {
          expect(barTop - cartTop, 'of the cartridge above the bar').to.be.closeTo(
            bandAt(width),
            0.5,
          );
          expect(cartFoot).to.be.greaterThan(barTop);
          expect(light).to.equal(ON);
        });
      });
    });
  });

  for (const path of ['/', '/products/fixture-app']) {
    it(`leaves nothing on ${path} under itself once it has the focus, on a phone`, () => {
      siteActions.resizeTo(390, 844);
      siteActions.visit(path);
      if (path === '/') deckPage.deck('Side projects').should('have.attr', 'data-deck-live');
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

  // The focus on a card behind turns the deck to it, and the card is still where it was when the
  // browser scrolls, or finds that it has nothing to scroll: the move to the front comes after. Where
  // the page moves a shelf at a time, that is not the deck's to mend: the window here is too low for
  // it, as a phone on its side is.
  it('leaves a card’s link above itself after the focus has turned the deck to it, on a phone on its side', () => {
    siteActions.resizeTo(844, 390);
    shelvesActions.visit('/');
    shelvesPage.lastShelfChange().should('have.property', 'whole', false);
    shelvesPage.root().should('not.have.attr', 'data-paged');
    deckPage.deck('Built and shipped').should('have.attr', 'data-deck-live');
    deckPage.frontName('Built and shipped').should('not.eq', 'Fixture app');
    slotBarActions.focusCardFromAboveTheBar('Built and shipped', 'Fixture app');
    deckPage.frontName('Built and shipped').should('eq', 'Fixture app');
    slotBarPage.focusedUnderBar().should(({ name, below }) => {
      expect(below, name).to.be.at.most(0.5);
    });
  });

  // A polaroid's link is its picture, and the ring of its focus goes round the paper below it too.
  it('leaves the whole of a polaroid above itself once its link has the focus, on a phone', () => {
    siteActions.resizeTo(390, 844);
    albumActions.visit('album-newer');
    for (const position of [1, 3]) {
      slotBarActions.focusPhotoFromBehindTheBar(position);
      slotBarPage.focusedPolaroidUnderBar().should('be.at.most', 0.5);
    }
  });

  // The focus lands on the title's link, and the cartridge goes on below it. The link is in sight
  // as it takes the focus, so that the page has to be moved for the rest of the cartridge alone.
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    for (const [path, name] of [
      ['/products/fixture-app', 'Fixture private product'],
      ['/side-projects/fixture-script', 'Fixture tool'],
    ] as const) {
      it(`brings all of a cartridge at the foot of ${path} clear of itself, ring and all, when its link in sight takes the focus, at ${width} wide`, () => {
        siteActions.resizeTo(width, height);
        open(path);
        slotBarActions.focusCartridgeFromAboveTheBar(name);
        slotBarPage.focusedCartridge().should((found) => {
          expect(found.ring, 'the ring').to.equal('solid');
          expect(found.underBar, 'how far the ring reaches under the bar').to.be.at.most(0.5);
        });
      });
    }
  }

  // The browser would bring in the link alone, which leaves the picture above it behind the header.
  it('brings all of a cartridge out from under the header, ring and all, when the focus comes back up to it', () => {
    siteActions.resizeTo(390, 500);
    open('/side-projects/fixture-script');
    slotBarActions.focusCartridgeFromAboveTheWindow('Fixture tool');
    slotBarPage.focusedCartridge().should((found) => {
      expect(found.tallerThanRoom, 'the cartridge is taller than the room').to.equal(false);
      expect(found.underHeader, 'how far the ring reaches under the header').to.be.at.most(0.5);
      expect(found.underBar, 'how far the ring reaches under the bar').to.be.at.most(0.5);
    });
  });

  // The last is for the script alone: Firefox does not scroll to a link of which a part shows, and the
  // cartridge reaches out of the room at both ends, so that asking for the cartridge moves nothing.
  it('shows the link of a cartridge that is taller than the room between header and bar', () => {
    for (const [width, height, focus] of [
      [1280, 300, slotBarActions.focusCartridgeFromBehindTheBar],
      [1280, 300, slotBarActions.focusCartridgeFromAboveTheWindow],
      [1280, 260, slotBarActions.focusCartridgeCutByTheBar],
    ] as const) {
      siteActions.resizeTo(width, height);
      open('/side-projects/fixture-script');
      focus('Fixture tool');
      slotBarPage.focusedCartridge().should((found) => {
        expect(found.tallerThanRoom, 'the cartridge is taller than the room').to.equal(true);
        expect(found.link.underBar, 'how far the link reaches under the bar').to.be.at.most(0.5);
        expect(found.link.underHeader, 'how far it reaches under the header').to.be.at.most(0.5);
      });
    }
  });

  it('leaves the page where it is when the focus is given back on a return to the window', () => {
    siteActions.resizeTo(390, 500);
    open('/side-projects/fixture-script');
    slotBarActions.focusCartridgeFromAboveTheBar('Fixture tool');
    slotBarActions.scrollToStart();
    sitePage.scrolled().should('equal', 0);
    slotBarActions.leaveTheWindowAndReturn();
    sitePage.scrolled().should('equal', 0);
  });

  it('leaves the whole footer above itself on a page scrolled to its end', () => {
    for (const path of ['/', '/products/fixture-app', '/about', MISSING]) {
      open(path);
      siteActions.scrollToEnd();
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

  // Only Chrome can be told that colours are forced. The grounds are then the page's own.
  describe('in forced colours', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('has a line along its upper edge, and its cartridge one round its face', () => {
      open('/products/fixture-app');
      slotBarPage.edges().should('deep.equal', { bar: 'none', cartridge: 'none' });
      chromeActions.forceColours();
      slotBarPage.edges().should('deep.equal', { bar: 'solid', cartridge: 'solid' });
    });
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
