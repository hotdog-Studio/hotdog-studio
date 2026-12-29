import * as albumActions from '../actions/album';
import * as chromeActions from '../actions/chrome';
import * as listActions from '../actions/list-shelves';
import * as siteActions from '../actions/site';
import * as albumPage from '../pages/album';
import * as polaroidsPage from '../pages/polaroids';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Album', () => {
  it('shows the album title, month, photo count and description', () => {
    albumActions.visit('album-newer');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Fixture newer album']);
    albumPage.metaText().should('eq', 'June 2025 · 3 photos');
    sitePage.main().should('contain.text', 'Fixture album with three photos');
  });

  it('lists the photos in capture order, giving the one without alt text the fallback', () => {
    albumActions.visit('album-newer');
    // Every photo's alt is listed, so this also checks that there are three.
    albumPage
      .photoAlts()
      .should('deep.equal', [
        'Fixture: a mustard gradient',
        'Fixture: a portrait photo stored sideways',
        'Fixture newer album, photo 3 of 3',
      ]);
  });

  it('says on each polaroid what the camera recorded, and no caption', () => {
    albumActions.visit('album-newer');
    const line = 'FixtureCam X1 | Fixture 35mm F1.8 | 35 mm · f/1.8 · 1/250 s · ISO 100';
    polaroidsPage.margins('album').should('deep.equal', [line, line, line]);
    // The caption is read in the viewer, which is closed and empty.
    sitePage.mentions('Fixture caption one.').should('be.false');
  });

  it('keeps an empty margin, no smaller, in an album that does not show its EXIF', () => {
    albumActions.visit('album-older');
    polaroidsPage.margins('album').should('deep.equal', ['', '']);
    // 3.5rem, which a margin with camera data is at least too.
    polaroidsPage.marginHeights('album').should((heights) => {
      expect(heights).to.have.length(2);
      expect(Math.min(...heights)).to.be.at.least(56);
    });
    albumActions.visit('album-newer');
    polaroidsPage.marginHeights('album').should((heights) => {
      expect(heights).to.have.length(3);
      expect(Math.min(...heights)).to.be.at.least(56);
    });
  });

  // The lines lie askew, so a box as wide as its margin would reach over the line above it, and the
  // accessibility gate cannot judge the contrast of words that another box lies over.
  it('gives each line of camera data a box no wider than its words', () => {
    albumActions.visit('album-newer');
    polaroidsPage.spareBesideCameraName(1).should('be.greaterThan', 100);
  });

  it('writes the camera data on paper', () => {
    albumActions.visit('album-newer');
    polaroidsPage.behindData('album').should((colours) => {
      expect(colours).to.have.length(9);
      for (const colour of colours) expect(colour).to.equal('rgb(247, 245, 239)');
    });
  });

  // Only Chrome can be asked for a scheme.
  describe('asked for each scheme in turn', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('writes the camera data on the same paper in the dark as in the light', () => {
      for (const { scheme, words } of [
        { scheme: 'light', words: 'rgb(26, 26, 26)' },
        { scheme: 'dark', words: 'rgb(237, 237, 237)' },
      ] as const) {
        chromeActions.showIn(scheme);
        albumActions.visit('album-newer');
        // The page's own text says that the scheme has been taken up.
        sitePage.bodyColour().should('equal', words);
        polaroidsPage.behindData('album').should((colours) => {
          expect(colours).to.have.length(9);
          for (const colour of colours) expect(colour).to.equal('rgb(247, 245, 239)');
        });
      }
    });
  });

  it('does not cut a photo: it is drawn at the proportions of its file', () => {
    albumActions.visit('album-newer');
    polaroidsPage.drawnShapes().should((shapes) => {
      expect(shapes).to.have.length(3);
      for (const { width, expected } of shapes) expect(width).to.be.closeTo(expected, 1);
    });
  });

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    it(`lets no polaroid cover another's camera data, ${width} wide`, () => {
      siteActions.resizeTo(width, height);
      albumActions.visit('album-newer');
      polaroidsPage.margins('album').should('have.length', 3);
      polaroidsPage.coveredData('album').should('deep.equal', []);
    });
  }

  it('draws the focus ring round the polaroid, and not round its link', () => {
    albumActions.visit('album-newer');
    albumActions.focusPhoto(2);
    polaroidsPage.ringStyles('album', 2).should('deep.equal', { polaroid: 'solid', link: 'none' });
    polaroidsPage.ringStyles('album', 1).its('polaroid').should('equal', 'none');
  });

  // It stays where it lay: the browser has scrolled its link clear of the bar at the bottom by then.
  it('lays each polaroid askew, and straightens and raises the one whose link has the focus', () => {
    albumActions.visit('album-newer');
    polaroidsPage
      .lie('album')
      .should('deep.equal', [
        '-2.5deg, none, 0px 4px, auto',
        '1.75deg, none, 0px -6px, auto',
        '-1deg, none, 4px 8px, auto',
      ]);
    albumActions.focusPhoto(2);
    polaroidsPage
      .lie('album')
      .should('deep.equal', [
        '-2.5deg, none, 0px 4px, auto',
        '0deg, 1.04, 0px -6px, 1',
        '-1deg, none, 4px 8px, auto',
      ]);
  });

  it('shows the photo stored sideways upright', () => {
    albumActions.visit('album-newer');
    albumPage.photo(2).should('have.attr', 'width', '600');
    albumPage.photo(2).should('have.attr', 'height', '900');
  });

  // Every picture offers AVIF and then WebP. The pass that draws the WebP is `webkit` on Windows.
  // On Linux, and so in CI, every pass draws the AVIF, and the WebP is asked for only by the test
  // without JavaScript below. If a browser changes what it takes, this says so.
  it('draws a photo in the first format that its browser takes', () => {
    albumActions.visit('album-newer');
    albumPage.photoFormat(1).should('equal', sitePage.takesAvif() ? 'avif' : 'webp');
  });

  it('an album’s name on the photos index opens the album', () => {
    listActions.visit('/photos');
    listActions.openEntry('Fixture newer album');
    sitePage.address().should('eq', '/photos/album-newer');
    sitePage.h1Texts().should('deep.equal', ['Fixture newer album']);
  });

  it('no photos page scrolls sideways at 320px', () => {
    siteActions.resizeTo(320, 640);
    for (const path of ['/photos', '/photos/album-newer']) {
      siteActions.visit(path);
      // A scrollbar that takes room would make the check after this one pass on up to its own width
      // of sideways scroll. cypress.config.ts hides Chrome's and overlays Firefox's.
      sitePage.layoutWidth().should((width) => {
        expect(width, path).to.equal(320);
      });
      // A callback, because the typed should('be.at.most') takes no message, and a failure has to
      // name its page.
      sitePage.scrollWidth().should((width) => {
        expect(width, path).to.be.at.most(320);
      });
    }
  });

  it('no album page scrolls sideways at 390px or at 320px', () => {
    for (const width of [390, 320]) {
      siteActions.resizeTo(width, 844);
      for (const path of ['/photos/album-newer', '/photos/album-older']) {
        siteActions.visit(path);
        sitePage.layoutWidth().should((laidOut) => {
          expect(laidOut, path).to.equal(width);
        });
        sitePage.scrollWidth().should((scrolled) => {
          expect(scrolled, path).to.be.at.most(width);
        });
      }
    }
  });

  describe('without JavaScript', () => {
    // Cypress cannot switch JavaScript off. This reads the page as the server sends it: the links
    // a browser without JavaScript would follow, and the image the first one leads to.
    it('a thumbnail links to a full-size image that loads', () => {
      // Each thumbnail links to its own photo's largest size, and the first photo's is 1600 wide.
      albumPage.servedThumbnailTargets('album-newer').should((hrefs) => {
        expect(hrefs).to.have.length(3);
        expect(hrefs[0]).to.match(/^\/photos\/album-newer\/[0-9a-f]{10}-1600\.webp$/);
        for (const href of hrefs)
          expect(href).to.match(/^\/photos\/album-newer\/[0-9a-f]{10}-\d+\.webp$/);
      });
      albumPage
        .servedThumbnailTargets('album-newer')
        .its(0)
        .then((href) => {
          servedPage.status(href).should('eq', 200);
          servedPage.contentType(href).should('eq', 'image/webp');
        });
    });
  });
});
