import * as homeActions from '../actions/home';
import * as qualityActions from '../actions/quality';
import * as siteActions from '../actions/site';
import * as qualityPage from '../pages/quality';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

const GATE_NAMES = [
  'Unit and component tests',
  'Browser tests',
  'Visual regression',
  'Accessibility',
  'Smoke test',
  'Links',
  'Photo privacy',
  'Lighthouse',
  'Container',
  'Placeholders',
];
const NO_RESULTS = GATE_NAMES.map(() => '');
const REPOSITORY = 'https://github.com/hotdog-Studio/hotdog-studio';
const NONE = 'No pipeline results were published with this build. View the repository';
const UNREADABLE =
  'The pipeline results published with this build could not be read. Open the raw file';
const BUILD = 'Build 128, commit 0123456, built 2026-12-20 14:03 UTC by Jenkins.';
// How far the one that moved furthest moved, in pixels. A missing one makes it NaN, which fails.
const furthestMove = (before: number[], after: number[]): number =>
  Math.max(...before.map((top, index) => Math.abs(top - (after[index] ?? Number.NaN))));

describe('Quality', () => {
  it("the footer's link opens it", () => {
    homeActions.visit();
    siteActions.followFooterLink('Built with Astro, tested with Cypress');
    sitePage.address().should('eq', '/quality');
    sitePage.title().should('eq', 'Quality · Thomas Southcott');
    sitePage.h1Texts().should('deep.equal', ['Quality']);
  });

  it('explains all ten gates in the HTML it serves, with one script, a module in a file of its own, and no inline styles', () => {
    qualityPage.servedGateSentences().should((sentences) => {
      expect(sentences.filter((sentence) => sentence.length > 30)).to.have.length(10);
    });
    qualityPage.servedNoscriptLinks().should('deep.equal', ['/quality/summary.json']);
    servedPage.lang('/quality').should('eq', 'en-GB');
    servedPage.moduleScripts('/quality').should('have.length', 1);
    servedPage.scripts('/quality').should('have.length', 1);
    servedPage.styleAttributes('/quality').should('have.length', 0);
    servedPage.styleElements('/quality').should('have.length', 0);
  });

  it("draws the fixture's run: the build, a word and figures for every gate, and the counts", () => {
    qualityActions.visit();
    qualityPage.statusText().should('eq', BUILD);
    qualityPage
      .statusLink('0123456')
      .should('have.attr', 'href', `${REPOSITORY}/commit/0123456789abcdef0123456789abcdef01234567`);
    qualityPage.gateNames().should('deep.equal', GATE_NAMES);
    qualityPage.gateStatuses().should(
      'deep.equal',
      GATE_NAMES.map(() => 'Passed'),
    );
    qualityPage.gateFigures().should((figures) => {
      expect([figures.length, figures[0], figures[7]]).to.deep.equal([
        10,
        'Tests 707, Failed 0, Skipped 0',
        'Pages 6, Lowest performance 97, Largest layout shift 0.01',
      ]);
    });
    qualityPage.counts().should('deep.equal', ['2', '4', '2', '2', '5', '4']);
    // What the script wrote went in without a style attribute, which the content policy would block.
    sitePage.styledInline().should('have.length', 0);
  });

  it('a build with no summary says so, links to the repository and still names the gates', () => {
    qualityActions.visitWithSummary(404);
    qualityPage.statusText().should('eq', NONE);
    qualityPage.statusLink('View the repository').should('have.attr', 'href', REPOSITORY);
    qualityPage.gateNames().should('deep.equal', GATE_NAMES);
    qualityPage.gateStatuses().should('deep.equal', NO_RESULTS);
  });

  it('reads the 204 the container will answer as no summary', () => {
    qualityActions.visitWithSummary(204);
    qualityPage.statusText().should('eq', NONE);
  });

  it('reads a request that fails as no summary', () => {
    qualityActions.visitWithSummaryUnreachable();
    qualityPage.statusText().should('eq', NONE);
  });

  for (const [what, body] of [
    ['a page of HTML', '<!doctype html><title>Sign in</title>'],
    ['an empty body', ''],
    ['half a file', '{"schemaVersion":1,"build":{"number":"128"'],
    ['a summary of a later version', '{"schemaVersion":2,"gates":[]}'],
  ] as const) {
    it(`a 200 that is ${what} says the results could not be read`, () => {
      qualityActions.visitWithSummary(200, body);
      qualityPage.statusText().should('eq', UNREADABLE);
      qualityPage
        .statusLink('Open the raw file')
        .should('have.attr', 'href', '/quality/summary.json');
      qualityPage.gateStatuses().should('deep.equal', NO_RESULTS);
    });
  }

  for (const [what, open, line] of [
    ['the build', () => qualityActions.visit(), BUILD],
    ['no results', () => qualityActions.visitWithSummary(404), NONE],
    ['results that could not be read', () => qualityActions.visitWithSummary(200, ''), UNREADABLE],
  ] as const) {
    it(`the link in the line about ${what} is at least 24px tall, at 320px`, () => {
      siteActions.resizeTo(320, 640);
      open();
      qualityPage.statusText().should('eq', line);
      qualityPage.statusLinkHeights().should((heights) => {
        expect(heights).to.have.length(1);
        expect(Math.min(...heights)).to.be.at.least(24);
      });
    });
  }

  // The layout-shift budget is 0.05 (§4.2). Under a pixel, because a line of text is a fraction taller than the room kept for it.
  // A width of 0 is the pass's own.
  for (const [answer, line, width] of [
    ['fixture', BUILD, 0],
    ['nothing', NONE, 0],
    ['unreadable', UNREADABLE, 0],
    ['fixture', BUILD, 320],
    ['unreadable', UNREADABLE, 320],
  ] as const) {
    it(`nothing moves when the answer comes: ${answer}${width === 0 ? '' : `, at ${width}px`}`, () => {
      if (width !== 0) siteActions.resizeTo(width, 640);
      qualityActions.visitWithSummaryHeld(answer);
      qualityPage.statusText().should('eq', '');
      qualityPage.tops().then((before) => {
        expect(before).to.have.length(11);
        qualityActions.letSummaryThrough();
        qualityPage.statusText().should('eq', line);
        qualityPage.tops().should((after) => {
          expect(furthestMove(before, after)).to.be.below(1);
        });
      });
      if (width !== 0) {
        sitePage.layoutWidth().should('eq', width);
        sitePage.scrollWidth().should('be.at.most', width);
      }
    });
  }
});
