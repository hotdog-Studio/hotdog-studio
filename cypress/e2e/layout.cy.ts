import * as albumActions from '../actions/album';
import * as chromeActions from '../actions/chrome';
import * as homeActions from '../actions/home';
import * as notFoundActions from '../actions/not-found';
import * as siteActions from '../actions/site';
import * as productPage from '../pages/product';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

// A page longer than any window that the suite opens.
const LONG = '/products/fixture-app';
const MISSING = '/no-such-page';
// The header's two heights (tokens.css), at the browser's own text size of 16px.
const HEAD = 72;
const NARROW = { head: 44, size: 104 };

// The home link and every link of the row lie within the header, and it within the window's width.
function headerHoldsItsContent(): void {
  sitePage.headerBox().then((header) => {
    const inside = ({
      x,
      y,
      width,
      height,
    }: {
      x: number;
      y: number;
      width: number;
      height: number;
    }) => {
      expect(y, 'top').to.be.at.least(header.y - 0.5);
      expect(y + height, 'foot').to.be.at.most(header.y + header.height + 0.5);
      expect(x, 'left').to.be.at.least(-0.5);
      expect(width).to.be.greaterThan(0);
    };
    sitePage.homeLinkBox().then(inside);
    sitePage.navLinkBoxes().should((links) => {
      expect(links).to.have.length(4);
      links.forEach(inside);
    });
  });
}

describe('Layout', () => {
  it(
    'the skip link comes first and moves focus to the main content',
    { browser: '!webkit' },
    () => {
      homeActions.visit();
      sitePage.firstFocusable().should('have.text', 'Skip to content');
      siteActions.pressTab();
      sitePage.skipLink().should('have.focus');
      // Clipped to 1px until focused, which still counts as visible, so check the width.
      sitePage.skipLinkWidth().should('be.greaterThan', 1);
      siteActions.pressEnter();
      sitePage.main().should('have.focus');
    },
  );

  it('the home page is titled with the name and the job title', () => {
    homeActions.visit();
    sitePage.title().should('eq', 'Thomas Southcott · Fixture QA Engineer');
  });

  it('no navigation item is current on the home page', () => {
    homeActions.visit();
    // A renamed or removed nav matches nothing and would pass the check below, so find it first.
    sitePage.navLinks().should('have.length', 4);
    sitePage.currentNavItems().should('have.length', 0);
  });

  it('the footer shows the build stamp and links to the quality page', () => {
    homeActions.visit();
    sitePage.footerText('local build').should('be.visible');
    sitePage
      .footerLink('Built with Astro, tested with Cypress')
      .should('have.attr', 'href', '/quality');
  });

  it('the footer links to Open Macro Builder and to AIM', () => {
    homeActions.visit();
    sitePage
      .footerLink('Open Macro Builder')
      .should('have.attr', 'href', 'https://omb.hotdog.studio');
    sitePage.footerLink('AIM').should('have.attr', 'href', 'https://github.com/hotdog-Studio/aim');
  });

  it('keeps a 16px gutter across phone widths and widens on the desktop', () => {
    for (const [width, gutter] of [
      [320, 16],
      [390, 16],
      [430, 16],
      [1280, 64],
    ] as const) {
      siteActions.resizeTo(width, 800);
      homeActions.visit();
      // A callback, because the typed should('be.closeTo') takes no message, and a failure has to
      // name its width.
      sitePage.mainLeftEdge().should((left) => {
        expect(left, `${width}px`).to.be.closeTo(gutter, 0.5);
      });
    }
  });

  it('declares the icon three ways, and the server has each file', () => {
    servedPage
      .iconLinks('/')
      .should('deep.equal', [
        '<link rel="icon" href="/favicon.ico" sizes="32x32">',
        '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
      ]);
    servedPage.contentType('/favicon.ico').should('eq', 'image/x-icon');
    servedPage.contentType('/favicon.svg').should('eq', 'image/svg+xml');
    servedPage.contentType('/apple-touch-icon.png').should('eq', 'image/png');
  });

  it('draws the icon inside the home link, 40 pixels square', () => {
    homeActions.visit();
    sitePage.homeIconDecodes().should('eq', true);
    sitePage.homeIconBox().should(({ width, height }) => {
      expect([width, height]).to.deep.equal([40, 40]);
    });
  });

  it('the header reads About, Products, Side projects, Photos', () => {
    homeActions.visit();
    sitePage.navLabels().should('deep.equal', ['About', 'Products', 'Side projects', 'Photos']);
  });

  it('every header item stays on one line at 320px', () => {
    siteActions.resizeTo(320, 800);
    homeActions.visit();
    // "Photos" cannot wrap, so four equal heights mean the two-word item did not either.
    sitePage.navLinkHeights().should((heights) => {
      expect(heights).to.have.length(4);
      expect(Math.max(...heights) - Math.min(...heights)).to.be.at.most(0.5);
    });
  });

  it('the header and its icon fit a 320px window', () => {
    siteActions.resizeTo(320, 800);
    homeActions.visit();
    sitePage.layoutWidth().should('eq', 320);
    sitePage.scrollWidth().should('be.at.most', 320);
  });

  describe('the header, which stays in view', () => {
    it('stays at the top of a long page, 4.5rem tall, over what scrolls under it', () => {
      siteActions.resizeTo(1280, 720);
      siteActions.visit(LONG);
      siteActions.scrollDownTo(1000);
      sitePage.scrolledBy().should('eq', 1000);
      sitePage.headerBox().should((box) => {
        expect(box).to.include({ x: 0, y: 0, width: 1280 });
        expect(box.height).to.be.closeTo(HEAD, 0.5);
      });
      // The page's own content is there too, and the header is what a pointer finds.
      sitePage.mainBox().should((main) => {
        expect(main.y).to.be.lessThan(0);
        expect(main.y + main.height).to.be.greaterThan(HEAD);
      });
      sitePage.onTopAt(HEAD / 2).should('eq', 'header');
    });

    it('is whole at the top of a page on a phone, and keeps only its row of links as it scrolls', () => {
      siteActions.resizeTo(390, 844);
      siteActions.visit(LONG);
      sitePage.headerBox().should((box) => {
        expect(box.y).to.equal(0);
        expect(box.height).to.be.closeTo(NARROW.size, 0.5);
      });
      headerHoldsItsContent();
      siteActions.scrollDownTo(1000);
      sitePage.headerBox().should((box) => {
        expect(box.y + box.height, 'what stays of it').to.be.closeTo(NARROW.head, 0.5);
      });
      sitePage.homeLinkBox().should((home) => {
        expect(home.y + home.height, 'the home link has left').to.be.at.most(0);
      });
      sitePage.navLinkBoxes().should((links) => {
        for (const { y, height } of links) {
          expect(y, 'a link’s top').to.be.at.least(0);
          expect(y + height, 'a link’s foot').to.be.at.most(NARROW.head);
        }
      });
      sitePage.onTopAt(NARROW.head / 2).should('eq', 'header');
    });

    // A link in the header lies in the room that the page keeps clear for the header, and a browser
    // that took it to be hidden there would move the page to show it.
    for (const [width, height] of [
      [1280, 720],
      [390, 844],
    ] as const) {
      it(`leaves the page where it is while the focus goes along it, at ${width} wide`, () => {
        siteActions.resizeTo(width, height);
        siteActions.visit(LONG);
        siteActions.scrollDownTo(1000);
        for (const label of ['About', 'Products', 'Side projects', 'Photos'] as const) {
          siteActions.focus(sitePage.navLink(label));
          sitePage.navLink(label).should('have.focus');
          sitePage.scrolledBy().should('eq', 1000);
        }
        siteActions.focus(sitePage.homeLink());
        sitePage.scrolledBy().should('eq', 1000);
        // On a phone the name's row had left with the page: it comes down for the focus.
        sitePage.homeLinkBox().should((home) => {
          expect(home.y).to.be.at.least(0);
        });
      });
    }

    it('shows the skip link over itself', () => {
      homeActions.visit();
      siteActions.focus(sitePage.skipLink());
      sitePage.skipLinkOnTop().should('eq', true);
    });

    // Wholly above the window, and wholly behind the header, where without the room that the page
    // keeps for the header a browser would leave it.
    for (const [where, at] of [
      ['above the window', -200],
      ['behind the header', 4],
    ] as const) {
      it(`brings what takes the focus ${where} to rest clear of itself`, () => {
        siteActions.visit(LONG);
        siteActions.focusWhereItLies(productPage.sourceLink('View the repository'), at);
        sitePage.focusedUnderHeader().should(({ name, top, headerFoot }) => {
          // The header is there to be clear of.
          expect(headerFoot).to.be.greaterThan(0);
          expect(top, name).to.be.at.least(headerFoot);
        });
      });
    }

    it('lets a jump to a part of the page come to rest clear of itself', () => {
      siteActions.visit(LONG);
      siteActions.scrollToEnd();
      siteActions.jumpTo('how-its-built');
      sitePage.targetUnderHeader('how-its-built').should(({ top, headerFoot }) => {
        expect(headerFoot).to.be.greaterThan(0);
        expect(top).to.be.at.least(headerFoot);
        expect(top).to.be.lessThan(headerFoot + 40);
      });
    });

    it('lets no page scroll sideways at 320 wide', () => {
      siteActions.resizeTo(320, 800);
      servedPage.sitemapAddresses('/sitemap-0.xml').then((addresses) => {
        expect(addresses.length).to.be.greaterThan(10);
        for (const path of addresses.map((address) => new URL(address).pathname)) {
          siteActions.visit(path);
          sitePage.layoutWidth().should('eq', 320);
          sitePage.scrollWidth().should('be.at.most', 320);
        }
        notFoundActions.visitMissing(MISSING);
        sitePage.scrollWidth().should('be.at.most', 320);
      });
    });

    it('is covered by the photo viewer of an album, once that is open', () => {
      albumActions.visit('album-newer');
      sitePage.onTopAt(20).should('eq', 'header');
      albumActions.openPhoto(1);
      sitePage.onTopAt(20).should('eq', 'dialog');
    });
  });

  // Only Chrome can be told that it is printing, or be set to another text size.
  describe('the header, on paper and for larger text', { browser: { family: 'chromium' } }, () => {
    afterEach(() => {
      chromeActions.showAsUsual();
      chromeActions.setTextSize(16);
    });

    it('does not stay in view on paper', () => {
      siteActions.visit(LONG);
      sitePage.headerPlacing().should('eq', 'sticky');
      chromeActions.showPrinted();
      sitePage.headerPlacing().should('eq', 'static');
    });

    // Its heights are in rem, and so grow with the text: at twice the size they still hold it all.
    for (const width of [320, 640, 1280]) {
      it(`holds what is in it at ${width} wide with text at twice the size`, () => {
        chromeActions.setTextSize(32);
        siteActions.resizeTo(width, 800);
        siteActions.visit(LONG);
        const narrow = width < 1280;
        sitePage.headerBox().should((box) => {
          expect(box.height).to.be.closeTo(2 * (narrow ? NARROW.size : HEAD), 0.5);
        });
        headerHoldsItsContent();
        sitePage.scrollWidth().should('be.at.most', width);
        siteActions.scrollDownTo(1500);
        const stays = 2 * (narrow ? NARROW.head : HEAD);
        sitePage.headerBox().should((box) => {
          expect(box.y + box.height).to.be.closeTo(stays, 0.5);
        });
        sitePage.navLinkBoxes().should((links) => {
          for (const { y, height } of links) {
            expect(y).to.be.at.least(0);
            expect(y + height).to.be.at.most(stays);
          }
        });
      });
    }
  });
});
