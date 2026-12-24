import { defineConfig } from 'cypress';

export default defineConfig({
  // WebKit runs through Playwright's build of it: the playwright-webkit package.
  experimentalWebKitSupport: true,
  retries: 0,
  video: false,
  // Nothing here uses fixtures. Screenshots and downloads go under reports/, which git ignores;
  // the runner gives each pass its own screenshots folder.
  fixturesFolder: false,
  screenshotsFolder: 'reports/cypress/screenshots',
  downloadsFolder: 'reports/cypress/downloads',
  e2e: {
    baseUrl: 'http://localhost:4321',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    // The desktop size. A pass overrides these two, and has to do it under this `e2e` key: a
    // root-level viewport loses to the values here.
    viewportWidth: 1280,
    viewportHeight: 720,
  },
});
