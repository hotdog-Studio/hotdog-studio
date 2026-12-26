import * as albumActions from '../actions/album';
import * as photosActions from '../actions/photos';
import * as siteActions from '../actions/site';
import * as albumPage from '../pages/album';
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

  it('an album card on the photos index opens its album', () => {
    photosActions.visit();
    photosActions.openAlbum('Fixture newer album');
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
