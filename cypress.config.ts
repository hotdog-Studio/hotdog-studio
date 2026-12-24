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
    // Chrome draws a scrollbar that takes 15px from the page, so a 320px viewport was laid out
    // 305px wide. Playwright's Chromium hid its scrollbars and the tests were written for that. The
    // layout-width line in the sideways-scroll tests fails if this stops working.
    setupNodeEvents(on) {
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.family === 'chromium' && browser.name !== 'electron') {
          launchOptions.args.push('--hide-scrollbars');
        }
        return launchOptions;
      });
    },
  },
});
