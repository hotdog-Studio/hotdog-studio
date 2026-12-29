import * as homeActions from '../actions/home';
import * as listActions from '../actions/list-shelves';
import * as siteActions from '../actions/site';
import * as listPage from '../pages/list-shelves';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Photos', () => {
  it('lists the albums newest first, leaving out the draft', () => {
    listActions.visit('/photos');
    listPage.names().should('deep.equal', ['Fixture newer album', 'Fixture older album']);
  });

  it('each album is pictured by its cover, which keeps what it shows', () => {
    listActions.visit('/photos');
    listPage.cover('Fixture newer album').should('have.attr', 'alt', 'Fixture: a mustard gradient');
    listPage.cover('Fixture older album').should('have.attr', 'alt', 'Fixture: older photo two');
  });

  it('declares en-GB and ships its scripts as files, with no inline script or style', () => {
    servedPage.lang('/photos').should('eq', 'en-GB');
    // The shelves' and the one that loads a cartridge.
    servedPage.moduleScripts('/photos').should('have.length', 2);
    servedPage.scripts('/photos').should('have.length', 2);
    servedPage.styleAttributes('/photos').should('have.length', 0);
  });

  it('paints the colour behind a cover from a stylesheet', () => {
    listActions.visit('/photos');
    listPage
      .cover('Fixture newer album')
      .should('not.have.css', 'background-color', 'rgba(0, 0, 0, 0)');
  });

  it('Photos is the current page in the header, and the header reaches it', () => {
    homeActions.visit();
    siteActions.followNavLink('Photos');
    sitePage.address().should('eq', '/photos');
    sitePage.navLink('Photos').should('have.attr', 'aria-current', 'page');
  });

  it('does not build the draft album', () => {
    // A published album is served, so the draft's 404 means it was left out, not that none was built.
    servedPage.status('/photos/album-newer').should('eq', 200);
    servedPage.status('/photos/album-draft').should('eq', 404);
  });
});
