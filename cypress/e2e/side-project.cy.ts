import * as lightboxActions from '../actions/lightbox';
import * as sideProjectActions from '../actions/side-project';
import * as siteActions from '../actions/site';
import * as lightboxPage from '../pages/lightbox';
import * as servedPage from '../pages/served';
import * as sideProjectPage from '../pages/side-project';
import * as sitePage from '../pages/site';

// The fixtures: a repository with a licence and a screenshot, a repository with neither, and no
// repository at all.
const PRIVATE = 'Source is private. Happy to walk through it in interview.';

describe('Side project', () => {
  it('the header gives the kind, the name, the tagline, the summary and the stack', () => {
    sideProjectActions.visit('fixture-tool');
    sideProjectPage.kind().should('eq', 'Fixture command-line tool');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Fixture tool']);
    sideProjectPage
      .tagline()
      .should('eq', 'Fixture tagline for a side project with a licence and a screenshot.');
    sideProjectPage
      .summary()
      .should(
        'eq',
        'A made-up side project with a repository, a licence, its own button, a link and a screenshot.',
      );
    sideProjectPage.stackNames().should('deep.equal', ['Python', 'pytest']);
  });

  it('with a button of its own: the button, then the repository and the extra links', () => {
    sideProjectActions.visit('fixture-tool');
    sideProjectPage
      .headerLinkNames()
      .should('deep.equal', ['Get the fixture tool', 'Repository', 'Changelog']);
    sideProjectPage.buttonNames().should('deep.equal', ['Get the fixture tool']);
    sideProjectPage
      .headerLink('Get the fixture tool')
      .should('have.attr', 'href', 'https://example.com/fixture-tool');
    sideProjectPage
      .headerLink('Repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-tool');
  });

  it('with a repository and no button of its own: one button, "View the code", and no second link', () => {
    sideProjectActions.visit('fixture-script');
    sideProjectPage.headerLinkNames().should('deep.equal', ['View the code']);
    sideProjectPage.buttonNames().should('deep.equal', ['View the code']);
    sideProjectPage
      .headerLink('View the code')
      .should('have.attr', 'href', 'https://github.com/example/fixture-script');
  });

  it('with no repository, no button and no link: no button and no empty row', () => {
    // The same question counts a row and three links on the page that has them.
    sideProjectActions.visit('fixture-tool');
    sideProjectPage.headerLinkCounts().should('deep.equal', { links: 3, rows: 1 });
    sideProjectActions.visit('fixture-gadget');
    sideProjectPage.headerLinkCounts().should('deep.equal', { links: 0, rows: 0 });
    sideProjectPage.buttonNames().should('deep.equal', []);
    sideProjectPage.repositoryLinks().should('have.length', 0);
  });

  it('a repository with a licence is open source, and the source panel names the licence', () => {
    sideProjectActions.visit('fixture-tool');
    sideProjectPage.sourceBadge().should('eq', 'Open source');
    sideProjectPage
      .sourceText()
      .should('eq', 'Open source under the MIT licence. View the repository');
    sideProjectPage
      .sourceLink('View the repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-tool');
  });

  it('a repository with no licence is public source, with the link and no licence sentence', () => {
    sideProjectActions.visit('fixture-script');
    sideProjectPage.sourceBadge().should('eq', 'Public source');
    sideProjectPage.sourceText().should('eq', 'View the repository');
    sideProjectPage
      .sourceLink('View the repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-script');
  });

  it('with no repository the source is private, and the panel says so', () => {
    sideProjectActions.visit('fixture-gadget');
    sideProjectPage.sourceBadge().should('eq', 'Private source');
    sideProjectPage.sourceText().should('eq', PRIVATE);
  });

  it('shows the screenshot and its caption', () => {
    sideProjectActions.visit('fixture-tool');
    sideProjectPage
      .screenshotAlts()
      .should('deep.equal', ['Fixture: a screenshot of the fixture tool']);
    sideProjectPage.captions().should('deep.equal', ['The only screenshot of the fixture tool.']);
    sideProjectPage.leadNaturalWidth().should('be.greaterThan', 0);
  });

  it('opens a screenshot in the picture viewer, and goes back to it on Close', () => {
    sideProjectActions.visit('fixture-tool');
    sideProjectActions.openScreenshot(1);
    lightboxPage.dialog().should('be.visible').and('have.attr', 'aria-label', 'Picture viewer');
    lightboxPage.image().should('have.attr', 'alt', 'Fixture: a screenshot of the fixture tool');
    lightboxPage.counter().should('have.text', '1 / 1');
    lightboxPage.caption().should('have.text', 'The only screenshot of the fixture tool.');
    lightboxActions.close();
    lightboxPage.dialog().should('not.be.visible');
    sideProjectPage.screenshotLink(1).should('have.focus');
    sitePage.address().should('eq', '/side-projects/fixture-tool');
  });

  it('has a screenshots section only when there is a screenshot', () => {
    // The same question finds the section on the page that has one.
    sideProjectActions.visit('fixture-tool');
    sideProjectPage
      .sectionNames()
      .should('deep.equal', ['Screenshots', 'Source', 'More side projects']);
    sideProjectActions.visit('fixture-script');
    sideProjectPage.sectionNames().should('deep.equal', ['Source', 'More side projects']);
  });

  it('renders the three sections of the body in order', () => {
    sideProjectActions.visit('fixture-script');
    // Smart punctuation renders the source's straight apostrophe as U+2019.
    sideProjectPage
      .sectionTitles()
      .should('deep.equal', ['What it does', 'How it’s built', 'How it’s tested']);
  });

  it('More side projects lists every other entry of the list, each linking to its page here', () => {
    sideProjectActions.visit('fixture-gadget');
    sideProjectPage
      .otherProjectNames()
      .should('deep.equal', [
        'Fixture public study',
        'Fixture sanitized study',
        'Fixture private study',
        'Fixture tool',
        'Fixture live study',
        'Fixture script',
      ]);
    sideProjectPage
      .otherProjectTargets()
      .should('deep.equal', [
        '/side-projects/fixture-public',
        '/side-projects/fixture-sanitized',
        '/side-projects/fixture-private',
        '/side-projects/fixture-tool',
        '/side-projects/fixture-live',
        '/side-projects/fixture-script',
      ]);
  });

  // The page's own entry is sixth of seven, so the one after it keeps the second colour, not the
  // first: colours go by the whole list.
  it('each other entry is a cartridge in the colour of its place in the whole list', () => {
    sideProjectActions.visit('fixture-gadget');
    sideProjectPage.otherProjectCartridges().should((cartridges) => {
      expect(
        cartridges.map(({ title, kind, badge, emblem, hue }) => [title, kind, badge, emblem, hue]),
      ).to.deep.equal([
        ['Fixture public study', '', 'Public source', 'code', '1'],
        ['Fixture sanitized study', '', 'Public edition', 'code', '2'],
        ['Fixture private study', '', 'Private source', 'code', '3'],
        ['Fixture tool', 'Fixture command-line tool', 'Open source', 'code', '4'],
        ['Fixture live study', '', 'Private source', 'code', '5'],
        ['Fixture script', 'Fixture script', 'Public source', 'code', '2'],
      ]);
      // A cartridge with no picture is one with none, and not one with a broken one.
      expect(cartridges.map(({ picture }) => picture !== '')).to.deep.equal([
        true,
        false,
        false,
        true,
        false,
        true,
      ]);
    });
  });

  // Four of 15rem and their gaps fit a page 1280 wide, and five do not.
  it('the other entries stand four to a row, those of a row as tall as each other', () => {
    siteActions.resizeTo(1280, 800);
    sideProjectActions.visit('fixture-gadget');
    sideProjectPage.otherProjectShells().should((shells) => {
      expect(shells).to.have.length(6);
      for (const { width } of shells) expect(width).to.be.closeTo(240, 0.5);
      const rows = [...new Set(shells.map(({ y }) => Math.round(y)))];
      expect(rows, 'two rows').to.have.length(2);
      for (const row of rows) {
        const inRow = shells.filter(({ y }) => Math.round(y) === row);
        expect(inRow).to.have.length(row === rows[0] ? 4 : 2);
        for (const { height } of inRow) expect(height).to.be.closeTo(inRow[0]?.height ?? 0, 0.5);
      }
    });
  });

  it('keeps inside the window on a phone, down to 320px', () => {
    for (const width of [390, 320]) {
      siteActions.resizeTo(width, 800);
      sideProjectActions.visit('fixture-gadget');
      sitePage.layoutWidth().should('eq', width);
      sitePage.scrollWidth().should('be.at.most', width);
    }
  });

  it('is titled with the project name and the site name, and described by its summary', () => {
    sideProjectActions.visit('fixture-script');
    sitePage.title().should('eq', 'Fixture script · Thomas Southcott');
    servedPage
      .metas('/side-projects/fixture-script', 'description')
      .should('deep.equal', [
        'A made-up side project with a repository, no licence, no screenshot and no button of its own.',
      ]);
  });

  it('Side projects stays the current page in the header', () => {
    sideProjectActions.visit('fixture-tool');
    sitePage.navLink('Side projects').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('does not build a draft side project', () => {
    // A published project is served, so the draft's 404 means it was left out, not that none was built.
    servedPage.status('/side-projects/fixture-tool').should('eq', 200);
    servedPage.status('/side-projects/fixture-draft-project').should('eq', 404);
  });

  it('declares en-GB and ships its scripts as files, with no inline script or style', () => {
    // The script of the cartridges at the foot of the page, the slot's and, where there is a
    // screenshot, the picture viewer's.
    for (const [slug, scripts] of [
      ['fixture-tool', 3],
      ['fixture-script', 2],
      ['fixture-gadget', 2],
    ] as const) {
      const path = `/side-projects/${slug}`;
      servedPage.lang(path).should('eq', 'en-GB');
      servedPage.moduleScripts(path).should('have.length', scripts);
      servedPage.scripts(path).should('have.length', scripts);
      servedPage.styleAttributes(path).should('have.length', 0);
      servedPage.styleElements(path).should('have.length', 0);
    }
  });
});
