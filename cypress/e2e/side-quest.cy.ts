import * as lightboxActions from '../actions/lightbox';
import * as sideQuestActions from '../actions/side-quest';
import * as siteActions from '../actions/site';
import * as lightboxPage from '../pages/lightbox';
import * as servedPage from '../pages/served';
import * as sideQuestPage from '../pages/side-quest';
import * as sitePage from '../pages/site';

// The fixtures: a repository with a licence and a screenshot, a repository with neither, and no
// repository at all.
const PRIVATE = 'Source is private. Happy to walk through it in interview.';

describe('Side quest', () => {
  it('the header gives the kind, the name, the tagline, the summary and the stack', () => {
    sideQuestActions.visit('fixture-tool');
    sideQuestPage.kind().should('eq', 'Fixture command-line tool');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Fixture tool']);
    sideQuestPage
      .tagline()
      .should('eq', 'Fixture tagline for a side quest with a licence and a screenshot.');
    sideQuestPage
      .summary()
      .should(
        'eq',
        'A made-up side quest with a repository, a licence, its own button, a link and a screenshot.',
      );
    sideQuestPage.stackNames().should('deep.equal', ['Python', 'pytest']);
  });

  it('with a button of its own: the button, then the repository and the extra links', () => {
    sideQuestActions.visit('fixture-tool');
    sideQuestPage
      .headerLinkNames()
      .should('deep.equal', ['Get the fixture tool', 'Repository', 'Changelog']);
    sideQuestPage.buttonNames().should('deep.equal', ['Get the fixture tool']);
    sideQuestPage
      .headerLink('Get the fixture tool')
      .should('have.attr', 'href', 'https://example.com/fixture-tool');
    sideQuestPage
      .headerLink('Repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-tool');
  });

  it('with a repository and no button of its own: one button, "View the code", and no second link', () => {
    sideQuestActions.visit('fixture-script');
    sideQuestPage.headerLinkNames().should('deep.equal', ['View the code']);
    sideQuestPage.buttonNames().should('deep.equal', ['View the code']);
    sideQuestPage
      .headerLink('View the code')
      .should('have.attr', 'href', 'https://github.com/example/fixture-script');
  });

  it('with no repository, no button and no link: no button and no empty row', () => {
    // The same question counts a row and three links on the page that has them.
    sideQuestActions.visit('fixture-tool');
    sideQuestPage.headerLinkCounts().should('deep.equal', { links: 3, rows: 1 });
    sideQuestActions.visit('fixture-gadget');
    sideQuestPage.headerLinkCounts().should('deep.equal', { links: 0, rows: 0 });
    sideQuestPage.buttonNames().should('deep.equal', []);
    sideQuestPage.repositoryLinks().should('have.length', 0);
  });

  it('a repository with a licence is open source, and the source panel names the licence', () => {
    sideQuestActions.visit('fixture-tool');
    sideQuestPage.sourceBadge().should('eq', 'Open source');
    sideQuestPage
      .sourceText()
      .should('eq', 'Open source under the MIT licence. View the repository');
    sideQuestPage
      .sourceLink('View the repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-tool');
  });

  it('a repository with no licence is public source, with the link and no licence sentence', () => {
    sideQuestActions.visit('fixture-script');
    sideQuestPage.sourceBadge().should('eq', 'Public source');
    sideQuestPage.sourceText().should('eq', 'View the repository');
    sideQuestPage
      .sourceLink('View the repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-script');
  });

  it('with no repository the source is private, and the panel says so', () => {
    sideQuestActions.visit('fixture-gadget');
    sideQuestPage.sourceBadge().should('eq', 'Private source');
    sideQuestPage.sourceText().should('eq', PRIVATE);
  });

  it('shows the screenshot and its caption', () => {
    sideQuestActions.visit('fixture-tool');
    sideQuestPage
      .screenshotAlts()
      .should('deep.equal', ['Fixture: a screenshot of the fixture tool']);
    sideQuestPage.captions().should('deep.equal', ['The only screenshot of the fixture tool.']);
    sideQuestPage.leadNaturalWidth().should('be.greaterThan', 0);
  });

  it('opens a screenshot in the picture viewer, and goes back to it on Close', () => {
    sideQuestActions.visit('fixture-tool');
    sideQuestActions.openScreenshot(1);
    lightboxPage.dialog().should('be.visible').and('have.attr', 'aria-label', 'Picture viewer');
    lightboxPage.image().should('have.attr', 'alt', 'Fixture: a screenshot of the fixture tool');
    lightboxPage.counter().should('have.text', '1 / 1');
    lightboxPage.caption().should('have.text', 'The only screenshot of the fixture tool.');
    lightboxActions.close();
    lightboxPage.dialog().should('not.be.visible');
    sideQuestPage.screenshotLink(1).should('have.focus');
    sitePage.address().should('eq', '/side-quests/fixture-tool');
  });

  it('has a screenshots section only when there is a screenshot', () => {
    // The same question finds the section on the page that has one.
    sideQuestActions.visit('fixture-tool');
    sideQuestPage
      .sectionNames()
      .should('deep.equal', ['Screenshots', 'Source', 'More side quests']);
    sideQuestActions.visit('fixture-script');
    sideQuestPage.sectionNames().should('deep.equal', ['Source', 'More side quests']);
  });

  it('renders the three sections of the body in order', () => {
    sideQuestActions.visit('fixture-script');
    // Smart punctuation renders the source's straight apostrophe as U+2019.
    sideQuestPage
      .sectionTitles()
      .should('deep.equal', ['What it does', 'How it’s built', 'How it’s tested']);
  });

  it('More side quests lists every other entry of the list, each linking to its page here', () => {
    sideQuestActions.visit('fixture-gadget');
    sideQuestPage
      .otherQuestNames()
      .should('deep.equal', [
        'Fixture public study',
        'Fixture sanitized study',
        'Fixture private study',
        'Fixture tool',
        'Fixture live study',
        'Fixture script',
      ]);
    sideQuestPage
      .otherQuestTargets()
      .should('deep.equal', [
        '/side-quests/fixture-public',
        '/side-quests/fixture-sanitized',
        '/side-quests/fixture-private',
        '/side-quests/fixture-tool',
        '/side-quests/fixture-live',
        '/side-quests/fixture-script',
      ]);
  });

  // The page's own entry is sixth of seven, so the one after it keeps the second colour, not the
  // first: colours go by the whole list.
  it('each other entry is a cartridge in the colour of its place in the whole list', () => {
    sideQuestActions.visit('fixture-gadget');
    sideQuestPage.otherQuestCartridges().should((cartridges) => {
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
    sideQuestActions.visit('fixture-gadget');
    sideQuestPage.otherQuestShells().should((shells) => {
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
      sideQuestActions.visit('fixture-gadget');
      sitePage.layoutWidth().should('eq', width);
      sitePage.scrollWidth().should('be.at.most', width);
    }
  });

  it('is titled with the name of the side quest and the site name, and described by its summary', () => {
    sideQuestActions.visit('fixture-script');
    sitePage.title().should('eq', 'Fixture script · Thomas Southcott');
    servedPage
      .metas('/side-quests/fixture-script', 'description')
      .should('deep.equal', [
        'A made-up side quest with a repository, no licence, no screenshot and no button of its own.',
      ]);
  });

  it('Side quests stays the current page in the header', () => {
    sideQuestActions.visit('fixture-tool');
    sitePage.navLink('Side quests').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('does not build a draft side quest', () => {
    // A published side quest is served, so the draft's 404 means it was left out, not that none was built.
    servedPage.status('/side-quests/fixture-tool').should('eq', 200);
    servedPage.status('/side-quests/fixture-draft-quest').should('eq', 404);
  });

  it('declares en-GB and ships its scripts as files, with no inline script or style', () => {
    // The script of the cartridges at the foot of the page, the slot's and, where there is a
    // screenshot, the picture viewer's.
    for (const [slug, scripts] of [
      ['fixture-tool', 3],
      ['fixture-script', 2],
      ['fixture-gadget', 2],
    ] as const) {
      const path = `/side-quests/${slug}`;
      servedPage.lang(path).should('eq', 'en-GB');
      servedPage.moduleScripts(path).should('have.length', scripts);
      servedPage.scripts(path).should('have.length', scripts);
      servedPage.styleAttributes(path).should('have.length', 0);
      servedPage.styleElements(path).should('have.length', 0);
    }
  });
});
