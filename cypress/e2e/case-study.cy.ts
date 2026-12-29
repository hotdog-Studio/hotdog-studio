import * as caseStudyActions from '../actions/case-study';
import * as siteActions from '../actions/site';
import * as caseStudyPage from '../pages/case-study';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Case study', () => {
  it('public: links the repository and shows its badges', () => {
    caseStudyActions.visit('fixture-public');
    caseStudyPage
      .sourceLink('View the repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-public');
    caseStudyPage.sourceImage('tests').should('be.visible');
  });

  it('sanitized: explains it is a public edition and links the repository', () => {
    caseStudyActions.visit('fixture-sanitized');
    caseStudyPage.sourceText().should('contain', 'Public edition of a private framework');
    caseStudyPage
      .sourceText()
      .should('contain', 'Fixture note: names and endpoints were replaced before publishing.');
    caseStudyPage.sourceLink('View the repository').should('be.visible');
  });

  it('private: says the source is private and links no repository anywhere', () => {
    caseStudyActions.visit('fixture-private');
    caseStudyPage
      .sourceText()
      .should('eq', 'Source is private. Happy to walk through it in interview.');
    caseStudyPage.repositoryLinks().should('have.length', 0);
  });

  it('renders the sections of the body in order', () => {
    caseStudyActions.visit('fixture-public');
    // Smart punctuation renders the source's straight apostrophe as U+2019.
    caseStudyPage
      .sectionTitles()
      .should('deep.equal', [
        'Context',
        'Problem',
        'Test strategy',
        'Stack',
        'Results',
        'What I’d change',
      ]);
  });

  it("highlights code at build time, declares en-GB and ships no script but the slot's, a file", () => {
    caseStudyActions.visit('fixture-public');
    caseStudyPage.firstHighlightedToken().should('be.visible');
    servedPage.lang('/side-projects/fixture-public').should('eq', 'en-GB');
    servedPage.moduleScripts('/side-projects/fixture-public').should('have.length', 1);
    servedPage.scripts('/side-projects/fixture-public').should('have.length', 1);
    // Prism, unlike Shiki, writes classes only, so the token colours need no inline styles.
    servedPage.styleAttributes('/side-projects/fixture-public').should('have.length', 0);
    servedPage.styleElements('/side-projects/fixture-public').should('have.length', 0);
  });

  it('Side projects stays the current page in the header on a case study', () => {
    caseStudyActions.visit('fixture-public');
    sitePage.navLink('Side projects').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('shows the live site link', () => {
    caseStudyActions.visit('fixture-live');
    caseStudyPage
      .pageLink('Live site')
      .should('have.attr', 'href', 'https://example.com/fixture-live');
  });

  it('private with a live site: links the site and no repository', () => {
    caseStudyActions.visit('fixture-live');
    // The header's link row is there, so finding no repository link in it means something.
    caseStudyPage.mainLink('Live site').should('be.visible');
    caseStudyPage.repositoryLinks().should('have.length', 0);
  });

  it('does not build draft case studies', () => {
    // A published study is served, so the draft's 404 means it was left out, not that none was built.
    servedPage.status('/side-projects/fixture-public').should('eq', 200);
    servedPage.status('/side-projects/fixture-draft').should('eq', 404);
  });

  it('no page scrolls sideways at 320px', () => {
    siteActions.resizeTo(320, 640);
    for (const path of [
      '/',
      '/side-projects',
      '/side-projects/fixture-public',
      '/side-projects/fixture-tool',
      '/side-projects/fixture-script',
      '/products',
      '/products/fixture-app',
      '/products/fixture-private',
      '/about',
    ]) {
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

  it('is titled with the study title and the site name', () => {
    caseStudyActions.visit('fixture-public');
    sitePage.title().should('eq', 'Fixture public study · Thomas Southcott');
  });

  it('has one h1, the study title', () => {
    caseStudyActions.visit('fixture-public');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Fixture public study']);
  });

  it('the header gives the role, period, stack, source and repository', () => {
    caseStudyActions.visit('fixture-public');
    caseStudyPage.terms().should('deep.equal', ['Role', 'Period']);
    caseStudyPage.definitions().should('deep.equal', ['QA engineer', '2024–2025']);
    caseStudyPage.stackNames().should('deep.equal', ['Playwright', 'TypeScript']);
    caseStudyPage.mainText('Public source').should('be.visible');
    caseStudyPage
      .mainLink('Repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-public');
    // The same question finds both links here, so finding none on a private study is an answer.
    caseStudyPage.repositoryLinks().should('have.length', 2);
  });

  it('a long code line scrolls inside its block, which keyboard users can focus', () => {
    siteActions.resizeTo(320, 640);
    caseStudyActions.visit('fixture-public');
    caseStudyPage.firstCodeBlock().should('have.attr', 'tabindex', '0');
    caseStudyPage.firstCodeBlockOverflows().should('eq', true);
    // The next line only means something if the layout is 320px wide.
    sitePage.layoutWidth().should('eq', 320);
    sitePage.scrollWidth().should('be.at.most', 320);
    caseStudyActions.focusFirstCodeBlock();
    caseStudyPage.firstCodeBlock().should('have.focus');
  });

  it('a wide table scrolls inside its own box, which keyboard users can focus', () => {
    siteActions.resizeTo(320, 640);
    caseStudyActions.visit('fixture-public');
    caseStudyPage.firstTableBox().should('have.attr', 'tabindex', '0');
    caseStudyPage.firstTableBoxOverflows().should('eq', true);
    // The next line only means something if the layout is 320px wide.
    sitePage.layoutWidth().should('eq', 320);
    sitePage.scrollWidth().should('be.at.most', 320);
    caseStudyActions.focusFirstTableBox();
    caseStudyPage.firstTableBox().should('have.focus');
  });

  it("a table's columns keep the alignment the Markdown gave them, with no style attribute", () => {
    caseStudyActions.visit('fixture-public');
    // The heading row, then the first row: a plain column, then left, centre and right.
    caseStudyPage
      .firstTableAlignments()
      .should('deep.equal', [
        'start',
        'left',
        'center',
        'right',
        'start',
        'left',
        'center',
        'right',
      ]);
    sitePage.styledInline().should('have.length', 0);
  });

  it('a diagram in the Markdown is served as a file of its own, with no style attribute', () => {
    caseStudyActions.visit('fixture-public');
    caseStudyPage
      .bodyImages()
      .should('have.length', 1)
      .and('have.attr', 'alt', 'Fixture: a diagram of three boxes joined by two lines')
      .and('not.have.attr', 'style');
    caseStudyPage.bodyImageAddresses().then(([address = '']) => {
      expect(address).to.match(/^\/_astro\/diagram\.[\w-]+\.svg$/);
      servedPage.contentType(address).should('eq', 'image/svg+xml');
    });
  });
});
