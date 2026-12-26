// Smoke (spec §8.6): every page of the real build answers, is a whole page, and keeps to the content
// policy it is served with. The guards fail a test for a console error or a failed request.
import * as smokeActions from '../actions/smoke';
import * as buildPage from '../pages/build';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';
import * as smokePage from '../pages/smoke';

const routes = buildPage.routes();

describe('the pages of the real build', () => {
  it('are there to check', () => {
    expect(routes).to.have.length.greaterThan(0);
  });

  for (const route of routes) {
    it(`${route} loads with a title and one main heading, and breaks no rule of its content policy`, () => {
      servedPage.status(route).should('equal', 200);
      smokeActions.open(route);
      sitePage.title().should('not.equal', '');
      sitePage.h1Texts().should('have.length', 1);
      smokePage.policyViolationsOf(route).should('deep.equal', []);
    });
  }

  it('control: a script written into a page is refused, and the gate hears it', () => {
    smokeActions.open('/');
    smokeActions.addInlineScript();
    smokePage.policyViolations().should('deep.equal', ['script-src-elem refused inline']);
    smokePage.inlineScriptRan().should('equal', false);
  });
});
