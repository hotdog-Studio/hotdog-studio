import * as siteActions from '../actions/site';
import * as sitePage from '../pages/site';

describe('Layout', () => {
  it('the home page is titled with the site name', () => {
    siteActions.visit('/');
    sitePage.title().should('eq', 'Thomas Southcott');
  });
});
